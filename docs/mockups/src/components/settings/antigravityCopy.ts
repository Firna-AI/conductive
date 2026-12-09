/**
 * The words of Antigravity outside the chat: its section in the Agents tab
 * of the account, its row in the Agents tab of the org settings and in the
 * agent step of Get started, and the note of the Leave dialog. Antigravity
 * has no login of the account or of the org. Each member signs in to Google
 * once, and every workspace of the member uses that sign-in.
 */
export const antigravityCopy = {
  name: 'Antigravity',
  description:
    'Runs the Gemini models on your Google AI Pro or Ultra plan. You sign in to Google once, for all your workspaces.',
  /** The name of the row of the Google sign-in in the section. */
  account: 'Google account',
  /** The state of the row while the person has a Google sign-in. */
  signedIn: 'Signed in',
  signOut: 'Sign out',
  /** The spoken name of Sign out. */
  signOutLabel: 'Sign out of Google',
  /** The share setting of the Google sign-in of the member. */
  share: {
    label: 'Let other members use your Google sign-in',
    on: 'Their messages in your sessions use your Google sign-in.',
    off: 'Their messages in your sessions start a new session.',
    warning:
      "Google's terms forbid sharing a Google AI plan with other people.",
  },
  /**
   * The switch of Antigravity decision 10 under the share setting: turns
   * that no person typed, such as automation runs, agent calls, and watch
   * wakes, run on the Google sign-in of the member only while it is on.
   */
  turns: {
    label: 'Let turns that no person typed use your Google sign-in',
    on: 'Automations, agent calls, and watch wakes run Gemini models on your sign-in.',
    off: 'Automations, agent calls, and watch wakes can then run Gemini models on your sign-in.',
  },
  /**
   * The note under the section: the cloud computers of an org no longer
   * get the Google sign-in of a person who loses access to the org, and
   * only Google can end a copy of the sign-in.
   */
  copies:
    "When you leave an org or lose access to it, its cloud computers no longer get your Google sign-in. A copy of the sign-in can outlive that. To end every copy, remove Antigravity's access in your Google account.",
  /** The same note in the Leave dialog, such as for Acme. */
  leaveCopies: (org: string) =>
    `${org}'s cloud computers then no longer get your Google sign-in. A copy of the sign-in can outlive that. To end every copy, remove Antigravity's access in your Google account.`,
  /** The line under Antigravity in the Agents tab of the org settings. */
  orgLine: 'Each member signs in once with their own Google account.',
  /**
   * The title and the words of the agent step of Get started, in place of
   * those of `getStartedCopy`, because they name the three agents and the
   * account of each. The other words of Get started come from
   * `getStartedCopy`.
   */
  getStartedTitle: '3. Connect Claude, Codex, or Antigravity',
  getStartedAgent:
    'Your agents run on your own Claude, OpenAI, or Google account, or on your own endpoint. Connect at least one now, and the others at any time in your account.',
} as const
