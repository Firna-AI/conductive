import { expect, it } from 'vitest'

import { ProviderError } from '../sandbox/errors'
import { readSavedScript } from './saved-script'
import { failedStartJob } from './start-failure'
import type { WorkspaceStartJob } from './start-types'
import { WorkspaceStartError } from './workspace-start'

/** The start of a Restart, with the time limit of each start. */
const RESTART_START: WorkspaceStartJob = {
  workspaceId: 'workspace-one',
  orgId: 'org-one',
  kind: 'resume',
  providerAccount: 'boat',
  imageName: null,
  startupScript: readSavedScript(''),
  environmentCiphertext: null,
  defaultBranch: 'main',
  turnId: 'turn-one',
  attempt: 'attempt-one',
  phase: 'machine',
  processId: null,
  stdoutOffset: 0,
  stderrOffset: 0,
  restart: 'start',
  deadlineAt: 1_000,
}

it.each([
  {
    failure: 'a start that fails',
    error: new WorkspaceStartError(null),
    now: 500,
    message: "The cloud computer didn't restart. Try again.",
  },
  {
    failure: 'a resume that the provider refuses for good',
    error: new ProviderError('conflict', 409, 'resume_failed'),
    now: 500,
    message:
      'The cloud computer cannot resume. Send feedback, and we will recover it.',
  },
  {
    failure: 'a start that passes its time limit',
    error: new WorkspaceStartError(null),
    now: 1_000,
    message:
      'The cloud computer did not start within the 20-minute limit. Try again.',
  },
])(
  'shows the Restart words only for a failure without its own words: $failure',
  ({ error, now, message }) => {
    expect(failedStartJob(RESTART_START, error, now).failure).toMatchObject({
      code: 'workspace_start_failed',
      message,
    })
  },
)
