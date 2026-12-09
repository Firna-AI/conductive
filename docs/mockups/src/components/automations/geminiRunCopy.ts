import { antigravityPaths } from '../../antigravityPaths'
import { paths } from '../../paths'
import { antigravityCopy } from '../settings/antigravityCopy'

/** The switch of Antigravity decision 10 by its label, in quotes. */
const turnsSwitch = `“${antigravityCopy.turns.label}”`

/**
 * Why the runs of an automation on a Gemini model cannot start: its owner
 * has no Google sign-in, or the switch for turns that no person typed of
 * the owner is off (Antigravity decision 10 D).
 */
export type GeminiBlock = 'no-sign-in' | 'switch-off'

/**
 * The words of an automation on a Gemini model of Antigravity (Antigravity
 * decision 10 D): the login of its runs, the hint under its prompt while
 * its runs cannot start, and the causes of a failed run. The owner gets a
 * link to the Agents tab of the account, where the Google sign-in and the
 * switch are. The switch shows only under a sign-in, so an owner without
 * one reads to sign in first.
 */
export const geminiRunCopy = {
  /** What the runs use, as in "Runs use your Google sign-in and…". */
  login: 'Google sign-in',
  /** The hint of the owner: its words, then the link, then a full stop. */
  ownHint: {
    'no-sign-in': 'To run Gemini models, sign in to Google in',
    'switch-off': `To run Gemini models, turn on ${turnsSwitch} in`,
  },
  /** The link of the hint of the owner, to the Agents tab in that state. */
  ownHintLink: {
    'no-sign-in': { label: 'Agents', to: antigravityPaths.accountNone },
    'switch-off': { label: 'Agents', to: paths.accountAgents },
  },
  /** The hint of another member, such as "Cal". */
  otherHint: {
    'no-sign-in': (owner: string) =>
      `Runs can use Gemini models after ${owner} signs in to Google.`,
    'switch-off': (owner: string) =>
      `Runs can use Gemini models after ${owner} turns on ${turnsSwitch}.`,
  },
  /** The cause of a run that failed on the switch, and its action. */
  turnsOff: (whose: string) => `${turnsSwitch} is off in ${whose} account.`,
  turnsOn: { label: 'Turn it on', to: paths.accountAgents },
  /** The cause of a run whose owner has no Google sign-in, and its action. */
  ownNoSignIn: "You aren't signed in to Google.",
  otherNoSignIn: (owner: string) => `${owner} isn't signed in to Google.`,
  signIn: { label: 'Sign in to Google', to: antigravityPaths.accountNone },
} as const
