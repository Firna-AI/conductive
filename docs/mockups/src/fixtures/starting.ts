/**
 * What the app shows while a sandbox starts: the steps so far, and the time
 * since the start began. It also holds the messages that the app saves
 * when a start fails.
 */

import { restartCopy } from '../../../../src/ui/components/workspace/restartCopy'
import { savedCarts } from './workspaces'

export type StartingLog = {
  title: string
  steps: readonly string[]
  elapsed: string
}

/**
 * A new workspace starts from the newest good build of the org's cloud
 * computer, which holds every repository of the org.
 */
export const creatingLog: StartingLog = {
  title: 'Starting the sandbox',
  steps: [
    'Starting from the cloud computer of Acme',
    'Fetching main of acme/storefront',
    `Creating branch ${savedCarts.branch}`,
  ],
  elapsed: '6s',
}

/**
 * The first second of the start of a new workspace, before its title comes:
 * only the first step shows.
 */
export const firstSecondLog: StartingLog = {
  ...creatingLog,
  steps: creatingLog.steps.slice(0, 1),
  elapsed: '1s',
}

/**
 * A stopped workspace resumes with its files as they were. Each resume
 * after a stop that ended every program shows this step.
 */
export const resumingLog: StartingLog = {
  title: 'Resuming the sandbox',
  steps: ['Resuming with your files as you left them'],
  elapsed: '3s',
}

/**
 * A resume after a stop that kept the running programs in memory: they go
 * on with the files. The startup script ran before the stop, and its
 * programs still run, so it does not run again.
 */
export const memoryResumingLog: StartingLog = {
  title: 'Resuming the sandbox',
  steps: [
    'Resuming with your files and programs as you left them',
    'Keeping your startup script running',
  ],
  elapsed: '4s',
}

/**
 * The start after Restart in the header state menu, which ended every
 * program: the cloud computer starts again with its files, and the startup
 * script runs again. The start is a resume, because older apps know only a
 * create and a resume, so it keeps the title of a resume.
 */
export const restartingLog: StartingLog = {
  title: 'Resuming the sandbox',
  steps: [
    'Ending every program',
    'Starting fresh with your files',
    'Applying your startup script',
  ],
  elapsed: '9s',
}

/** Why a start failed: a failure, or the 20-minute limit. */
export const startErrorKeys = ['failed', 'time-limit', 'restart'] as const

export type StartError = (typeof startErrorKeys)[number]

/**
 * The message that the app saves for a start that failed. The app shows it
 * as it is, because a start that passed its limit has the same error code.
 */
export const startErrors: Readonly<Record<StartError, string>> = {
  failed: 'The cloud computer could not start. Try again.',
  'time-limit':
    'The cloud computer did not start within the 20-minute limit. Try again.',
  restart: restartCopy.computerFailed,
}
