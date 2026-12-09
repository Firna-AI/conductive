import { antigravityPaths } from '../../antigravityPaths'
import { paths } from '../../paths'
import { antigravityCopy } from '../settings/antigravityCopy'

/** The switch of Antigravity decision 10 by its label, in quotes. */
const turnsSwitch = `“${antigravityCopy.turns.label}”`

/**
 * The words of an automation on a Gemini model of Antigravity (Antigravity
 * decision 10 D): the login of its runs, the hint under its prompt while
 * the switch for turns that no person typed is off, and the causes of a
 * failed run. The hint and the cause name the switch, and the owner gets a
 * link to the Agents tab of the account, where the switch is.
 */
export const geminiRunCopy = {
  /** What the runs use, as in "Runs use your Google sign-in and…". */
  login: 'Google sign-in',
  /** The hint of the owner: its words, then the link, then a full stop. */
  ownHint: `To run Gemini models, turn on ${turnsSwitch} in`,
  ownHintLink: { label: 'Agents', to: paths.accountAgents },
  /** The hint of another member, such as "Cal". */
  otherHint: (owner: string) =>
    `Runs can use Gemini models after ${owner} turns on ${turnsSwitch}.`,
  /** The cause of a run that failed on the switch, and its action. */
  turnsOff: (whose: string) => `${turnsSwitch} is off in ${whose} account.`,
  turnsOn: { label: 'Turn it on', to: paths.accountAgents },
  /** The cause of a run whose owner has no Google sign-in, and its action. */
  ownNoSignIn: "You aren't signed in to Google.",
  otherNoSignIn: (owner: string) => `${owner} isn't signed in to Google.`,
  signIn: { label: 'Sign in to Google', to: antigravityPaths.accountNone },
} as const
