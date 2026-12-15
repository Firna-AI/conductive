import type { WorkspaceState } from '../../shared/generated/WorkspaceState'
import { restartableStates } from '../../ui/components/workspace/restartCopy'

/**
 * Whether the viewer may use Restart in the header, which restarts the
 * cloud computer of the workspace: the workspace takes changes, and its
 * software runs. Stop and Restart of a service follow the same rule. The API checks
 * the right again at each request.
 */
export function mayRestartSoftware(
  readOnly: boolean,
  state: WorkspaceState,
): boolean {
  return !readOnly && restartableStates.has(state)
}
