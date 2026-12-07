import type { RunSource } from '../components/workspace/RunLinks'
import { conversations, type ChatItem } from '../fixtures/conversations'
import { freshSessionPrompt } from '../fixtures/terminal'
import { runWorkspaces, type RunWorkspaceKey } from '../fixtures/runWorkspaces'
import type { StartingLog } from '../fixtures/starting'
import {
  waitingWatchesIn,
  type WaitingWatch,
} from '../fixtures/waitingConversations'
import { postcodeLookup } from '../fixtures/archivedWorkspaces'
import {
  checkoutAutocomplete,
  savedCarts,
  type OpenableWorkspace,
  type Workspace,
} from '../fixtures/workspaces'
import { paths } from '../paths'
import type { WorkspaceState } from './workspaceState'

/**
 * The automation page that the header of each run workspace links to. The
 * failed runs link to the page whose Runs list shows them.
 */
const automationPaths: Readonly<Record<RunWorkspaceKey, string>> = {
  'pull-request': paths.automation,
  'run-now': paths.automationRunNow,
  'start-failed': paths.automationFailedRuns,
  'turn-failed': paths.automationFailedRuns,
}

/** The record of each workspace that a screen can show open. */
const openableRecords: Readonly<Record<OpenableWorkspace, Workspace>> = {
  'checkout-autocomplete': checkoutAutocomplete,
  'saved-carts': savedCarts,
  'postcode-lookup': postcodeLookup,
}

/**
 * The open workspace, its chat, the watches of the session that wait, and
 * the automation of its run, if any.
 */
export type OpenWorkspace = {
  record: Workspace
  items: readonly ChatItem[]
  waiting?: readonly WaitingWatch[]
  run?: RunSource
}

/**
 * The workspace that the screen opens. A run workspace shows the chat of
 * its run at the stage of the conversation: its first message, which waits
 * while the sandbox starts, or its first turn.
 */
export function openWorkspace(state: WorkspaceState): OpenWorkspace {
  if (state.run === undefined) {
    return {
      record: openableRecords[state.workspace],
      items: conversations[state.conversation],
      waiting: waitingWatchesIn(state.conversation),
    }
  }
  const run = runWorkspaces[state.run]
  return {
    record: run.workspace,
    items: state.conversation === 'queued' ? run.queued : run.firstTurn,
    run: { ...run.origin, automationTo: automationPaths[state.run] },
  }
}

/** The steps of the first start of a run workspace. */
export function runStartingLog(state: WorkspaceState): StartingLog | undefined {
  return state.run === undefined ? undefined : runWorkspaces[state.run].starting
}

/** The prompt of the terminal of a new workspace, on its own branch. */
export function freshPromptFor(state: WorkspaceState): string {
  if (state.run === undefined) return freshSessionPrompt
  const { workspace } = runWorkspaces[state.run]
  return `${workspace.repository} (${workspace.branch}) $ `
}
