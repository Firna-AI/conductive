import type { StartStep } from '../../shared/generated/StartStep'
import type { WorkspaceStart } from '../../shared/generated/WorkspaceStart'
import type { Repository } from '../../shared/org-settings'
import type { WorkspaceResponse } from '../../shared/workspaces'
import { changeWorkspace, requireWorkspace, type DevBackend } from './backend'
import { RouteError } from './router'
import type { OrgState } from './state'

/** The time from the start of one step to the start of the next one. */
const STEP_MS = 1_200

/** A start step before it runs: its ID and its product text. */
interface PlannedStep {
  id: string
  label: string
}

/** A resume brings the files back as the user left them. */
const resumePlan: readonly PlannedStep[] = [
  { id: 'restore', label: 'Resuming with your files as you left them' },
]

/**
 * A resume after a stop that kept the running programs in memory. The
 * programs of the startup script still run, so it keeps them running.
 */
const memoryResumePlan: readonly PlannedStep[] = [
  {
    id: 'restore',
    label: 'Resuming with your files and programs as you left them',
  },
  { id: 'startup', label: 'Keeping your startup script running' },
]

/** The start after Restart, which ends every program first. */
const restartPlan: readonly PlannedStep[] = [
  { id: 'stop', label: 'Ending every program' },
  { id: 'restore', label: 'Starting fresh with your files' },
  { id: 'startup', label: 'Applying your startup script' },
]

/** The states whose header state offers Restart, as the Worker checks. */
const RESTARTABLE = new Set(['ready', 'working', 'input', 'unread'])

/** A new workspace starts from the org image, fetches, and makes its branch. */
export function createPlan(
  orgName: string,
  repository: Repository,
  branch: string,
): PlannedStep[] {
  return [
    { id: 'image', label: `Starting from the cloud computer of ${orgName}` },
    {
      id: 'fetch',
      label: `Fetching ${repository.defaultBranch} of ${repository.fullName}`,
    },
    { id: 'branch', label: `Creating branch ${branch}` },
  ]
}

function running(step: PlannedStep, at: number): StartStep {
  return { ...step, state: 'running', startedAt: at, completedAt: null }
}

/** Stops the steps of a start that runs, as Archive does. */
export function cancelStart(org: OrgState, workspaceId: string): void {
  org.running.get(workspaceId)?.()
  org.running.delete(workspaceId)
}

function later(org: OrgState, workspaceId: string, run: () => void): void {
  const timer = setTimeout(() => {
    org.running.delete(workspaceId)
    run()
  }, STEP_MS)
  org.running.set(workspaceId, () => clearTimeout(timer))
}

/** The last step is done, so the workspace is ready. */
function finish(backend: DevBackend, org: OrgState, workspaceId: string): void {
  const current = org.workspaces.find((item) => item.id === workspaceId)
  if (!current) return
  org.starts.set(workspaceId, { start: null, error: null })
  changeWorkspace(backend, org, {
    ...current,
    state: 'ready',
    updatedAt: backend.now(),
  })
}

/**
 * Runs the steps of a start. The first step runs at once, and the answer
 * holds it. About every 1.2 s a step completes and the next one starts,
 * and a `start.updated` event tells the open tabs. After the last step,
 * a `workspace.updated` event says that the workspace is ready. `head`
 * gives the kind of the start, and `fresh` for the start after Restart.
 */
export function runStart(
  backend: DevBackend,
  org: OrgState,
  workspaceId: string,
  head: Pick<WorkspaceStart, 'kind' | 'fresh'>,
  plan: readonly PlannedStep[],
): WorkspaceStart {
  cancelStart(org, workspaceId)
  const startedAt = backend.now()
  let start: WorkspaceStart = {
    ...head,
    startedAt,
    steps: [running(plan[0], startedAt)],
  }
  org.starts.set(workspaceId, { start, error: null })
  const complete = (index: number) => {
    const at = backend.now()
    const steps = start.steps.map((step, position): StartStep =>
      position === index
        ? { ...step, state: 'completed', completedAt: at }
        : step,
    )
    const last = index === plan.length - 1
    start = {
      ...start,
      steps: last ? steps : [...steps, running(plan[index + 1], at)],
    }
    org.starts.set(workspaceId, { start, error: null })
    backend.emit(workspaceId, { type: 'start.updated', start })
    if (last) finish(backend, org, workspaceId)
    else later(org, workspaceId, () => complete(index + 1))
  }
  later(org, workspaceId, () => complete(0))
  return start
}

/** The error of a first start that failed, as the Worker saves it. */
const startFailure = {
  code: 'workspace_start_failed',
  message: 'The cloud computer could not start. Try again.',
  log: null,
}

/**
 * The first start of a new workspace fails at its first step, as a cloud
 * computer that did not start: the workspace shows the error state with
 * the saved error, and Try again starts it again.
 */
export function failFirstStart(
  backend: DevBackend,
  org: OrgState,
  workspaceId: string,
  plan: readonly PlannedStep[],
): Pick<WorkspaceResponse, 'start' | 'error'> {
  cancelStart(org, workspaceId)
  const at = backend.now()
  const failed: StartStep = {
    ...plan[0],
    state: 'failed',
    startedAt: at,
    completedAt: at,
  }
  const record = {
    start: { kind: 'create', startedAt: at, steps: [failed] },
    error: startFailure,
  } satisfies Pick<WorkspaceResponse, 'start' | 'error'>
  org.starts.set(workspaceId, record)
  const current = requireWorkspace(org, workspaceId)
  changeWorkspace(backend, org, { ...current, state: 'error', updatedAt: at })
  return record
}

/**
 * Resume of a stopped workspace, and Try again after a start that failed.
 * A recorded start, which has no steps that run, starts again too.
 */
export function resumeWorkspace(
  backend: DevBackend,
  org: OrgState,
  workspaceId: string,
): void {
  const current = requireWorkspace(org, workspaceId)
  const stuck = current.state === 'starting' && !org.running.has(workspaceId)
  if (current.state !== 'stopped' && current.state !== 'error' && !stuck) {
    return
  }
  // A stop that kept memory brings the programs back once.
  const plan = org.memory.delete(workspaceId) ? memoryResumePlan : resumePlan
  runStart(backend, org, workspaceId, { kind: 'resume' }, plan)
  // The time of a change keeps the last one as its minimum, as the Worker
  // does, so a Resume orders after the Restore of the same tick.
  changeWorkspace(backend, org, {
    ...current,
    state: 'starting',
    updatedAt: Math.max(backend.now(), current.updatedAt),
  })
}

/**
 * Restart in the header state: a cold stop and a fresh start of the cloud
 * computer, as a resume that says `fresh`. The Worker refuses another
 * state with 409.
 */
export function restartWorkspace(
  backend: DevBackend,
  org: OrgState,
  workspaceId: string,
): void {
  const current = requireWorkspace(org, workspaceId)
  if (!RESTARTABLE.has(current.state))
    throw new RouteError(
      409,
      'workspace_not_running',
      'The cloud computer is not running. Open the workspace and try again.',
    )
  org.memory.delete(workspaceId)
  backend.endPrograms(workspaceId)
  runStart(
    backend,
    org,
    workspaceId,
    { kind: 'resume', fresh: true },
    restartPlan,
  )
  changeWorkspace(backend, org, {
    ...current,
    state: 'starting',
    updatedAt: Math.max(backend.now(), current.updatedAt),
  })
}

/** The `stop` preview: the sandbox stops while its workspace is open. */
export function stopLater(
  backend: DevBackend,
  org: OrgState,
  workspaceId: string,
  wait: number,
): void {
  setTimeout(() => {
    const current = org.workspaces.find((item) => item.id === workspaceId)
    if (
      !current ||
      current.state === 'archived' ||
      current.state === 'stopped'
    ) {
      return
    }
    cancelStart(org, workspaceId)
    org.starts.set(workspaceId, { start: null, error: null })
    if (backend.state.stopMemory) org.memory.add(workspaceId)
    else backend.endPrograms(workspaceId)
    changeWorkspace(backend, org, { ...current, state: 'stopped' })
  }, wait)
}
