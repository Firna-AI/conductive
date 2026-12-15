import type { Agent } from '../../../shared/generated/Agent'
import type { LoginKind } from './agentConnectCopy'
import { SettingSwitch } from './SettingSwitch'

/** What a message of another member in a session of the owner does. */
const valueHints = {
  shared: 'Their messages in your sessions use this login.',
  kept: 'Their messages in your sessions start a new session.',
} as const

/**
 * What the switch does not stop, after the hint of each value. The
 * workspace tools act for the sender of a turn, so a message of another
 * member that joins a turn of the owner can have an agent spend the login,
 * also while the switch is off.
 */
const turnHints = {
  shared:
    "Agents in turns you start can also use it when another member's message asks",
  kept: "Agents in turns you start can still use this login when another member's message asks",
} as const

/**
 * Whether the login can pay for the images of the turns of its owner: an
 * OpenAI API key or a ChatGPT sign-in of Codex. An own endpoint never pays
 * for images, also for Codex.
 */
function paysForImages(agent: Agent, kind: LoginKind): boolean {
  return agent === 'codex' && (kind === 'api-key' || kind === 'token')
}

/** The hint under the label, which names images as the example of a use. */
function shareHint(shared: boolean, images: boolean): string {
  const value = shared ? 'shared' : 'kept'
  const example = images ? ', for example to make images' : ''
  return `${valueHints[value]} ${turnHints[value]}${example}.`
}

/**
 * The share setting of a connected login, under its row: whether other
 * members' messages in the sessions of its owner run on it. When it is
 * off, such a message starts a new session on the login of its sender. The
 * hint under the label says what the current value does. Its second
 * sentence says what the switch does not stop: in a turn that the owner
 * starts, agents can use the login when another member's message asks.
 * Under an OpenAI API key or a ChatGPT sign-in of Codex, it names images as
 * the example, as `agent` and `kind` decide.
 *
 * The switch shows the saved value, or the new value while `saving`. After
 * a change that the app did not save, `error` gives the cause, and the
 * switch shows the saved value again. The spoken name of the switch starts
 * with the name of the agent, from the element with the id `nameId`.
 */
export function LoginShare(props: {
  nameId: string
  agent: Agent
  kind: LoginKind
  shared: boolean
  onChange: (shared: boolean) => void
  saving?: boolean
  error?: string | null
}) {
  return (
    <SettingSwitch
      error={props.error}
      hint={shareHint(props.shared, paysForImages(props.agent, props.kind))}
      label="Let other members' messages use this login"
      nameId={props.nameId}
      onChange={props.onChange}
      saving={props.saving}
      value={props.shared}
    />
  )
}
