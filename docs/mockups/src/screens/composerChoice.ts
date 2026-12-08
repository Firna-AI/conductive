import {
  geminiChoice,
  noFastChoice,
  type ModelChoice,
} from '../fixtures/agents'
import type { Workspace } from '../fixtures/workspaces'
import type { WorkspaceState } from './workspaceState'

/**
 * The model, the effort, and the speed of the next message of a state: those
 * of the workspace, the same with fast mode on, a model that offers no fast
 * mode, the model of the workspace at Max, or Gemini 4 Neon High of
 * Antigravity.
 */
export function choiceOf(
  state: WorkspaceState,
  workspace: Workspace,
): ModelChoice {
  switch (state.modelChoice) {
    case 'workspace':
      return workspace.choice
    case 'fast':
      return { ...workspace.choice, fast: true }
    case 'no-fast':
      return noFastChoice
    case 'max':
      return { ...workspace.choice, effort: 'max' }
    case 'gemini':
      return geminiChoice
  }
}
