import type { WorkspaceStartJob } from './start-types'

/**
 * The words of a command step of a start. A resume whose startup script
 * still runs from before a memory stop keeps it running (instabox decision
 * 9 E).
 */
export function stepLabel(
  job: Pick<WorkspaceStartJob, 'phase' | 'keptMemory'>,
): string {
  if (job.phase === 'fetch') return 'Fetching the default branch'
  if (job.phase === 'branch') return 'Creating your branch'
  return job.keptMemory?.script === 'keep'
    ? 'Keeping your startup script running'
    : 'Applying your startup script'
}
