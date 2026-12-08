import { orgs } from './orgs'
import { checkoutAutocomplete } from './workspaces'

/**
 * A Google sign-in of Cal in one workspace, as the Agents tab of the
 * account lists it: the workspace, its org, and when he signed in. The app
 * keeps a record of each sign-in with its state and its time, and no
 * secret. The sign-in itself stays in the cloud computer of the workspace.
 */
export type GoogleSignIn = {
  key: string
  workspace: string
  org: string
  signedIn: string
}

/**
 * The Google sign-ins of Cal: one in a workspace of Acme, after the
 * sign-in card of its chat, and one in a workspace of Futex.
 */
export const googleSignIns: readonly GoogleSignIn[] = [
  {
    key: checkoutAutocomplete.key,
    workspace: checkoutAutocomplete.name,
    org: orgs.acme.name,
    signedIn: '1 hour ago',
  },
  {
    key: 'search-ranking',
    workspace: 'Search ranking',
    org: orgs.futex.name,
    signedIn: '3 days ago',
  },
]

/**
 * The address of Google's sign-in page that Antigravity gave for the
 * sign-in of Cal. Only the browser of Cal gets it, and the chat history
 * never holds it.
 */
export const googleSignInAddress =
  'https://accounts.google.com/o/oauth2/v2/auth?response_type=code&access_type=offline&state=b7Kq2v'

/** The code from Google's page that Cal pasted, which Google did not accept. */
export const pastedGoogleCode = '4/1AVMBsJhXq7dLm2pR9tWzK0cE'
