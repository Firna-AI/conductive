import type { RunnerConnections } from '../chat/runner-connections'
import type { ChatStore } from '../chat/store'
import { retryAutomationReport } from '../chat/automation-run'
import type { BrowserTabs } from '../chat/browser-tabs'
import type { DeviceRuntime } from '../devices/runtime'
import type { SecretRuntime } from '../secrets/runtime'
import type { WorkspaceCompositionEnv } from '../chat/workspace-integration'
import type { WorkspaceMembersReceiver } from '../members/workspace-receiver'
import type { ReceiverStorage } from '../members/receiver-storage'
import { orgLifecycleActive } from '../members/composition-data'
import type { WorkspaceAlarms } from './alarms'
import { WorkspaceAlarmTasks } from './alarm-tasks'
import type { WorkspaceGitHub } from './github'
import type { WorkspaceFeatures } from './workspace'
import type { WorkspaceJobs } from '../lifecycle/workspace-jobs'
import type { DispatchAutomaticRestart } from '../lifecycle/automatic-restart'
import { pendingContinue } from '../lifecycle/continue-types'
import { reportQueueFixes } from '../merge-queue/fix-report'
import {
  pendingRepositoryChange,
  pendingWorkspaceChange,
} from '../lifecycle/repository-change-types'
import {
  expireWorkspacePreviews,
  runWorkspaceAlarms,
} from '../workspace-alarms'

interface WorkspaceAlarmInput {
  context: DurableObjectState
  env: WorkspaceCompositionEnv
  now: () => number
  alarms: WorkspaceAlarms
  storage: ReceiverStorage
  browsers: BrowserTabs
  runner: RunnerConnections
  devices: DeviceRuntime
  secrets: SecretRuntime
  members: WorkspaceMembersReceiver
  github: WorkspaceGitHub
  features: WorkspaceFeatures
  jobs: Pick<WorkspaceJobs, 'continuation' | 'repositoryChange'>
  lifecycle: (dispatchRestart?: DispatchAutomaticRestart) => Promise<void>
  chatStore: ChatStore
  sessionWatches: () => Promise<void>
  sessionWakeUps: () => Promise<void>
}

export class WorkspaceAlarmRunner {
  private readonly input: WorkspaceAlarmInput
  private readonly tasks: WorkspaceAlarmTasks

  constructor(input: WorkspaceAlarmInput) {
    this.input = input
    this.tasks = new WorkspaceAlarmTasks(input.context)
  }

  async alarm(): Promise<void> {
    const { alarms, now, browsers, devices } = this.input
    const startedAt = now()
    const security = await alarms.takeSecurity(startedAt)
    const claimAt = startedAt + 2_000
    if (security.has('browser'))
      await alarms.run('browser', claimAt, () => browsers.alarm())
    if (security.has('runner'))
      this.tasks.start('runner', () =>
        alarms.run('runner', claimAt, () => this.input.runner.alarm()),
      )
    if (security.has('devices'))
      this.tasks.start('devices', async () => {
        try {
          await alarms.run('devices', claimAt, () => devices.alarm())
        } catch (error) {
          await alarms.set('devices', now() + 2_000)
          throw error
        }
      })
    if (security.has('secrets'))
      this.tasks.start('secrets', () =>
        alarms.run('secrets', claimAt, () => this.input.secrets.reconcile()),
      )
    await alarms.deferRegular(now() + 2_000)
    this.tasks.start('regular', () => this.regular(security))
  }

  async settled(): Promise<void> {
    await this.tasks.settled()
    await this.input.browsers.settled()
  }

  private async regular(security: ReadonlySet<string>): Promise<void> {
    const { alarms, now, members, env } = this.input
    try {
      if (!(await members.active())) {
        await alarms.deferRegular(now() + 30_000)
        return
      }
      const fence = await members.readFence()
      if (
        fence &&
        !(await orgLifecycleActive(env.DB, fence.orgId, fence.generation))
      ) {
        await alarms.deferRegular(now() + 30_000)
        await alarms.set('lifecycle:access', now() + 30_000)
        return
      }
      const { lifecycle, github, features, storage, jobs } = this.input
      await runWorkspaceAlarms(
        alarms,
        now,
        {
          continuation: async () => {
            if (await pendingContinue(storage))
              await jobs.continuation.advance()
          },
          repositoryChange: async () => {
            if (await pendingRepositoryChange(storage))
              await jobs.repositoryChange.advance()
          },
          lifecycleAllowed: async () =>
            !(await pendingWorkspaceChange(storage)) ||
            Boolean(await storage.get('lifecycle:start-job')),
          lifecycle: () =>
            lifecycle(
              this.tasks.has('restart')
                ? undefined
                : (work) => this.tasks.start('restart', work),
            ),
          github: () => github.alarm(),
          previews: () =>
            expireWorkspacePreviews(storage, alarms, features.previews),
          devices: async () => {},
          publishRevocations: async () => {
            const id = await storage.get<string>('previews:workspace-id')
            if (id) await features.publishRevocations(id)
          },
          automationReport: () =>
            retryAutomationReport(env.DB, this.input.chatStore, now),
          queueFixReport: () => reportQueueFixes(env, storage),
          sessionWatches: this.input.sessionWatches,
          sessionWakeUps: this.input.sessionWakeUps,
        },
        { securityHandled: true, fallbackLifecycle: security.size === 0 },
      )
      await alarms.deferRegular(null)
    } catch (error) {
      await alarms.deferRegular(now() + 2_000)
      throw error
    }
  }
}
