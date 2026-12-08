import { paths } from './paths'

/**
 * The catalogue paths of the Google sign-in of Antigravity that screens
 * link to: the steps in the cloud computer of a workspace, and the steps in
 * a sign-in computer from Account settings, Get started, and New workspace.
 */
export const antigravityPaths = {
  /** The notice of a workspace, and the steps in its cloud computer. */
  notice: 'app/google-sign-in',
  address: 'app/google-sign-in/steps',
  code: 'app/google-sign-in/steps/code',
  done: 'app/google-sign-in/steps/done',
  /** The notice on a stopped cloud computer, and its start after the press. */
  stopped: 'app/google-sign-in/stopped',
  stoppedStarting: 'app/google-sign-in/stopped/starting',
  /** Another workspace, whose Gemini session runs with no notice. */
  secondWorkspace: 'app/google-sign-in/second-workspace',
  /** The Agents tab of the account, before the sign-in and during it. */
  accountNone: 'app/account/antigravity/none',
  accountStarting: 'app/account/google-sign-in',
  accountCode: 'app/account/google-sign-in/code',
  /** The steps of the sign-in in Get started of Cal, after Create org. */
  getStartedStarting: 'app/sign-in/get-started/google',
  getStartedCode: 'app/sign-in/get-started/google/code',
  getStartedDone: 'app/sign-in/get-started/google/done',
  /** New workspace with a Gemini model, and the steps of the sign-in. */
  newWorkspace: 'app/new-workspace/google-sign-in',
  newWorkspaceStarting: 'app/new-workspace/google-sign-in/starting',
  newWorkspaceCode: 'app/new-workspace/google-sign-in/code',
  newWorkspaceDone: 'app/new-workspace/google-sign-in/done',
} as const

/**
 * Where each action of a Google sign-in leads in the catalogue: Sign in to
 * Google, Sign in with the code, Cancel, and Try again. An action without a
 * path leads nowhere, and Cancel shows only with a path, because only a
 * sign-in computer offers it.
 */
export type GoogleSignInLinks = {
  start?: string
  code?: string
  cancel?: string
  retry?: string
}

/** The links of the steps in the cloud computer of a workspace. */
export const workspaceSignInLinks: GoogleSignInLinks = {
  start: antigravityPaths.address,
  code: antigravityPaths.done,
  retry: antigravityPaths.address,
}

/** The links of the steps in a sign-in computer of the Agents tab. */
export const accountSignInLinks: GoogleSignInLinks = {
  start: antigravityPaths.accountStarting,
  code: paths.accountAgents,
  cancel: antigravityPaths.accountNone,
  retry: antigravityPaths.accountStarting,
}

/** The links of the steps in a sign-in computer of Get started. */
export const getStartedSignInLinks: GoogleSignInLinks = {
  start: antigravityPaths.getStartedStarting,
  code: antigravityPaths.getStartedDone,
  cancel: paths.getStartedOrgCreated,
  retry: antigravityPaths.getStartedStarting,
}

/** The links of the steps in a sign-in computer of New workspace. */
export const newWorkspaceSignInLinks: GoogleSignInLinks = {
  start: antigravityPaths.newWorkspaceStarting,
  code: antigravityPaths.newWorkspaceDone,
  cancel: antigravityPaths.newWorkspace,
  retry: antigravityPaths.newWorkspaceStarting,
}
