import { modelAgents, type ModelAgentKey } from '../../fixtures/agents'
import styles from '../../../../../src/ui/components/chat/AgentMark.module.css'

/** Two letters for each agent, in place of a brand logo. */
const letters: Readonly<Record<ModelAgentKey, string>> = {
  claude: 'CL',
  codex: 'CX',
  antigravity: 'AG',
}

/**
 * The mark of an agent: its two letters on a small tile, in the label font.
 * The app draws no brand logo. The mark names the agent to screen readers.
 */
export function AgentMark(props: { agent: ModelAgentKey }) {
  const { name } = modelAgents[props.agent]
  return (
    <span aria-label={name} className={styles.mark} role="img" title={name}>
      {letters[props.agent]}
    </span>
  )
}
