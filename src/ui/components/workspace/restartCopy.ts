import type { ActivityStatus } from '../workspaces/activityStatus'

/**
 * The states whose header state opens the menu with Restart and Restart
 * computer. Starting already restarts. Stopped and Couldn't start keep their
 * Resume and Try again bars, and an archived workspace has no running
 * software.
 */
export const restartableStates: ReadonlySet<ActivityStatus> = new Set([
  'ready',
  'working',
  'input',
  'unread',
])

/**
 * The words of Restart in the header state menu. Restart restarts the agent
 * runner and the preview relay of the cloud computer, after it downloads
 * the newest software. The commands that agents started end with the
 * runner. The services and the shells of the terminals keep running, but
 * an open terminal tab disconnects until the agents are back.
 */
export const restartCopy = {
  menuLabel: 'Cloud computer',
  item: 'Restart',
  note: 'Restarts the agents and the port previews, and installs updates. Services keep running.',
  confirmTitle: 'Stop the agent and restart?',
  confirmBody:
    'An agent is working. Restart stops its turn and the commands that agents started. Services and the commands in the terminals keep running.',
  confirmAction: 'Restart',
  updateCheckFailed: "Couldn't check for updates.",
  updateCheckFailedBody: 'The restart uses the installed software.',
  failedToast: "Couldn't restart.",
  failed: "The software didn't restart. Try again.",
} as const

/**
 * The words of Restart computer, beside Restart in the header state menu. It
 * ends every program of the cloud computer, with each service, each command
 * in the terminals, and any agent turn, then starts the computer again with
 * its files. It always asks first, because it ends programs for every member
 * of the workspace. The words say what it does to this computer, so they
 * stay true whether a stop of the computer keeps its running programs or
 * not.
 */
export const computerRestartCopy = {
  item: 'Restart computer',
  note: 'Ends every program and service, then starts the cloud computer again with your files.',
  confirmTitle: 'Restart the cloud computer?',
  confirmBody:
    'It ends every program, service, and terminal command, and any agent turn, for everyone in this workspace. Your files and chat stay.',
  confirmAction: 'Restart computer',
} as const
