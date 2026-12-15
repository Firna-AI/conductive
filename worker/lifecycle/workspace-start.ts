import { suspendedOrgError } from '../data/org-access'
import { HttpError } from '../http'
import { suspendedUserError } from '../data/user-access'
import type { MaskedStartLog } from './masked-start-log'
import type { WorkspaceStartResult } from './start-types'

/** The words of a failed start that has no words of its own. */
export const WORKSPACE_START_FAILED =
  'The cloud computer could not start. Try again.'

export class WorkspaceStartError extends HttpError {
  readonly log: MaskedStartLog | null
  constructor(log: MaskedStartLog | null, message = WORKSPACE_START_FAILED) {
    super(502, 'workspace_start_failed', message)
    this.log = log
  }
}

/** A resume that the provider refuses for good needs an operator. */
export function workspaceResumeRefused(): WorkspaceStartError {
  return new WorkspaceStartError(
    null,
    'The cloud computer cannot resume. Send feedback, and we will recover it.',
  )
}

export function workspaceStartFailure(
  error: Extract<WorkspaceStartResult, { ok: false }>['error'],
): HttpError {
  if (error.code === 'org_suspended') return suspendedOrgError()
  if (error.code === 'user_suspended')
    return Object.assign(suspendedUserError(), { message: error.message })
  return Object.assign(new WorkspaceStartError(error.log), error)
}
