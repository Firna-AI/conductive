import { createApp } from '../application'
import { DEVICE_TEST_NOW } from '../devices/clock.test-support'
import { NativeAlarmWorkspace } from '../lifecycle/native-alarm-workspace.test-support'
import type { ReceiverOwnership } from '../members/workspace-receiver'
import type { AppEnv } from '../env'
import { featureResult } from './result'
import { scheduleWorkspaceAlarm } from './alarms'
import type { ImageCoordinatorState } from '../lifecycle/image-timers'
import { number, record, sendMessage, string } from '../chat/inputs'
import { readJsonObject } from '../http/json-body'
import type { ReadySessionWatch } from '../chat/session-watch-records'
import { heldOperation } from '../test-support/held-operation'

const app = createApp({ now: () => DEVICE_TEST_NOW })

export class Workspace extends NativeAlarmWorkspace {
  private readonly instance = crypto.randomUUID()
  private suspensions = 0
  private readonly observers = new Map<number, () => void>()
  private runnerAccess?: ReturnType<typeof heldOperation>
  private watchReply:
    | {
        id: string
        entered: Promise<void>
        enter(): void
        released: Promise<void>
        release(): void
      }
    | undefined

  holdSessionWatchReply(id: string): void {
    let enter!: () => void
    let release!: () => void
    const entered = new Promise<void>((resolve) => {
      enter = resolve
    })
    const released = new Promise<void>((resolve) => {
      release = resolve
    })
    this.watchReply = {
      id,
      entered,
      enter,
      released,
      release,
    }
  }

  waitForSessionWatchReply(): Promise<void> {
    if (!this.watchReply) throw new Error('No watch reply is held.')
    return this.watchReply.entered
  }

  releaseSessionWatchReply(): void {
    this.watchReply?.release()
  }

  holdRunnerAccess(): Promise<void> {
    return this.chat.store.run(async () => {
      const peer = this.chat.runner.connections.current?.peer
      if (!peer) throw new Error('The runner is not connected.')
      const held = heldOperation()
      this.runnerAccess = held
      const authorize = peer.authorize.bind(peer)
      peer.authorize = async () => {
        peer.authorize = authorize
        const allowed = await authorize()
        await held.wait()
        return allowed
      }
    })
  }

  waitForRunnerAccess(): Promise<void> {
    if (!this.runnerAccess) throw new Error('No runner access read is held.')
    return this.runnerAccess.entered
  }

  releaseRunnerAccess(): void {
    this.runnerAccess?.release()
    this.runnerAccess = undefined
  }

  async acceptSessionWatch(watch: ReadySessionWatch) {
    const outcome = await super.acceptSessionWatch(watch)
    const held = this.watchReply
    if (held?.id === watch.id) {
      held.enter()
      await held.released
      this.watchReply = undefined
    }
    return outcome
  }

  async suspendMemberLifecycle(
    ownership: ReceiverOwnership,
    workspaceId: string | null,
  ) {
    const pending = super.suspendMemberLifecycle(ownership, workspaceId)
    const completed = pending.then(
      (value) => ({ ok: true as const, value }),
      (error: unknown) => ({ ok: false as const, error }),
    )
    await this.ctx.storage.transaction(async () => undefined)
    this.observers.get(++this.suspensions)?.()
    const result = await completed
    if (!result.ok) throw result.error
    return result.value
  }

  waitForSuspension(count: number): Promise<void> {
    return new Promise((resolve) => {
      if (this.suspensions >= count) resolve()
      else this.observers.set(count, resolve)
    })
  }

  async fetch(request: Request): Promise<Response> {
    if (new URL(request.url).pathname === '/__test/features') {
      const input = await readJsonObject(request)
      const action = string(input.action)
      if (action === 'terminal-request') {
        const headers = new Headers(request.headers)
        if (input.origin === null) headers.delete('Origin')
        else headers.set('Origin', string(input.origin))
        return super.fetch(
          new Request(new URL(string(input.path), request.url), {
            method: string(input.method),
            headers,
            body: '{}',
          }),
        )
      }
      if (action === 'connections')
        return Response.json(await this.inspectFeatureConnections())
      if (action === 'state')
        return Response.json(await this.inspectFeatureState())
      if (action === 'summary')
        return Response.json(await this.readChatWorkspaceSummary())
      if (action === 'initialize') {
        const data = record(input.input)
        const turn = record(data.firstTurn)
        await this.initializeLifecycle({
          workspaceId: string(data.workspaceId),
          orgId: string(data.orgId),
          firstMessage: sendMessage(record(data.firstMessage)),
          firstTurn: {
            turnId: string(turn.turnId),
            sessionId: string(turn.sessionId),
            senderUserId: string(turn.senderUserId),
          },
        })
      } else if (action === 'stopped') await this.lifecycleStopped()
      else if (action === 'seed')
        await this.seedFeatureState(record(input.values))
      else if (action === 'use-org-secret')
        await this.chat.changeWorkspace(string(input.workspaceId), (view) =>
          view.secrets.use([string(input.secretId)]),
        )
      else if (action === 'advance')
        await this.advanceStartAlarm(
          input.at === undefined ? undefined : number(input.at),
        )
      else return new Response(null, { status: 404 })
      return Response.json(null)
    }
    if (
      new URL(request.url).pathname === '/__test/continue-restart' &&
      request.method === 'POST'
    )
      this.ctx.abort(
        'Restart the Continue fixture with durable work still pending.',
      )
    return super.fetch(request)
  }

  async runSecurityAlarmAt(at: number): Promise<void> {
    await this.advanceStartAlarm(at)
  }

  async inspectFeatureConnections() {
    await this.chat.runLifecycle(async () => undefined)
    return {
      instance: this.instance,
      sockets: this.ctx.getWebSockets().map((socket) => socket.readyState),
    }
  }

  async inspectFeatureState() {
    return [...(await this.ctx.storage.list()).entries()]
  }

  async sessionWatchReceipt(watchId: string) {
    const id = await this.chat.store.workspaceId()
    return id
      ? this.chat.readWorkspace(id, (view) => view.watches.receipt(watchId))
      : undefined
  }

  clearSessionWakeUpAlarm(): Promise<void> {
    return this.integration.alarms.set('session-wake-ups', null)
  }

  waitForActivity(): Promise<void> {
    return this.activity.settled()
  }

  lateSummaryOutcome() {
    return featureResult(() => this.readChatWorkspaceSummary())
  }

  lateAlarmOutcome() {
    return featureResult(() => this.integration.alarms.set('github', 0))
  }

  async seedFeatureState(values: Record<string, unknown>) {
    for (const [key, value] of Object.entries(values))
      await this.ctx.storage.put(
        key,
        key.startsWith('alarm:') && typeof value === 'number'
          ? Math.max(this.testAlarmTime(), value)
          : value,
      )
    if ('org-image:coordinator' in values) {
      const image = await this.ctx.storage.get<ImageCoordinatorState>(
        'org-image:coordinator',
      )
      if (image)
        await this.integration.alarms.set(
          'lifecycle:image',
          Math.max(this.testAlarmTime(), image.nextAt),
        )
    }
    await this.ctx.storage.transaction((transaction) =>
      scheduleWorkspaceAlarm(transaction),
    )
  }
}

export default {
  ...app,
  async fetch(request: Request, env: AppEnv, execution: ExecutionContext) {
    const url = new URL(request.url)
    if (
      url.pathname === '/__test/continue-restart' ||
      url.pathname === '/__test/features'
    ) {
      const id = url.searchParams.get('workspace')
      if (!id || !env.WORKSPACES) return new Response(null, { status: 400 })
      return env.WORKSPACES.getByName(id).fetch(request)
    }
    if (new URL(request.url).pathname === '/__test/scheduled') {
      await app.scheduled(
        { cron: '*/15 * * * *', scheduledTime: Date.now(), noRetry() {} },
        env,
      )
      return new Response(null)
    }
    return app.fetch(request, env, execution)
  },
}
