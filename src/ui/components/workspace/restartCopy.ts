import type { ActivityStatus } from '../workspaces/activityStatus'

/**
 * The states whose header state opens the menu with Restart. Starting
 * already restarts. Stopped and Couldn't start keep their Resume and Try
 * again bars, and an archived workspace has no running software.
 */
export const restartableStates: ReadonlySet<ActivityStatus> = new Set([
  'ready',
  'working',
  'input',
  'unread',
])

/**
 * The words of Restart in the header state menu (instabox decision 10 A).
 * Restart restarts the whole cloud computer cold: it ends every program,
 * service, terminal command, and agent turn, installs updates, and starts
 * the computer again with its files. The chat stays. It always asks first,
 * because it ends programs for every member of the workspace. The words say
 * what it does to this computer, so they stay true on every computer.
 */
export const restartCopy = {
  menuLabel: 'Cloud computer',
  item: 'Restart',
  note: 'Ends every program and service, installs updates, then starts the cloud computer again with your files.',
  confirmTitle: 'Restart the cloud computer?',
  confirmBody:
    'It ends every program, service, and terminal command, and any agent turn, for everyone in this workspace. Your files and chat stay.',
  confirmAction: 'Restart',
  updateCheckFailed: "Couldn't check for updates.",
  updateCheckFailedBody: 'The restart uses the installed software.',
  /** The title of the toast of a Restart that the app refused or that failed. */
  failedToast: "Couldn't restart the cloud computer.",
  /** A failed automatic restart, which restarts only the app's software. */
  failed: "The software didn't restart. Try again.",
  /** A failed Restart of the whole cloud computer (design call 42). */
  computerFailed: "The cloud computer didn't restart. Try again.",
} as const
