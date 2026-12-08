/**
 * The words of Antigravity outside the chat: its section in the Agents tab
 * of the account, its row in the Agents tab of the org settings and in the
 * agent step of Get started, and the note of the Leave dialog. Antigravity
 * has no login of the account or of the org. Each member signs in to Google
 * in each workspace, from the sign-in card of the chat.
 */
export const antigravityCopy = {
  name: 'Antigravity',
  description:
    'Runs the Gemini models on your Google AI Pro or Ultra plan. You sign in to Google once in each workspace.',
  /** The spoken name of the list of the workspaces with a sign-in. */
  listLabel: 'Google sign-ins',
  /** The line under a workspace in the list, such as for Acme. */
  signedIn: (org: string, when: string) => `${org} · Signed in ${when}`,
  signOut: 'Sign out',
  /** The spoken name of Sign out, such as for Checkout address autocomplete. */
  signOutLabel: (workspace: string) => `Sign out of Google in ${workspace}`,
  /** The line in place of the list, while the member has no sign-in. */
  empty: 'Pick a Gemini model in a workspace to sign in to Google there.',
  /** The share setting of every Google sign-in of the member. */
  share: {
    label: 'Let other members use your Google sign-in',
    on: 'Their messages in your sessions use your Google sign-in.',
    off: 'Their messages in your sessions start a new session.',
    warning:
      "Google's terms forbid sharing a Google AI plan with other people.",
  },
  /**
   * The note under the section: a person who loses access to an org loses
   * the Google sign-ins in its cloud computers, and only Google can end a
   * copy of a sign-in.
   */
  copies:
    "When you leave an org or lose access to it, its cloud computers remove your Google sign-ins. A copy of a sign-in can outlive that. To end every copy, remove Antigravity's access in your Google account.",
  /** The same note in the Leave dialog, such as for Acme. */
  leaveCopies: (org: string) =>
    `${org}'s cloud computers then remove your Google sign-ins. A copy of a sign-in can outlive that. To end every copy, remove Antigravity's access in your Google account.`,
  /** The line under Antigravity in the Agents tab of the org settings. */
  orgLine: 'Members sign in with their own Google account in each workspace.',
  /** The line under Antigravity in the agent step of Get started. */
  getStartedLine:
    'You sign in to Google in each workspace where you pick a Gemini model.',
  /**
   * The words of the agent step of Get started, in place of those of
   * `getStartedCopy`, because they name the account of each of the three
   * agents. The other words of Get started come from `getStartedCopy`.
   */
  getStartedAgent:
    'Your agents run on your own Claude, OpenAI, or Google account, or on your own endpoint. Connect Claude or Codex now, or at any time in your account.',
} as const
