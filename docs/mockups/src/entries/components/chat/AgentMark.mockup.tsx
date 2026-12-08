import { defineComponent } from '@mokly/mokly'
import { AgentMark } from '../../../components/chat/AgentMark'
import { modelAgentKeys } from '../../../fixtures/agents'

/**
 * The mark of an agent, registered with Mokly. Its pages show the mark of
 * each agent.
 */
export const agentMark = defineComponent({
  slug: 'agent-mark',
  title: 'Agent mark',
  description:
    'The mark of an agent: its two letters on a small tile, in the label font, in place of a brand logo. Menus of agents and models show it. Screen readers hear the name of the agent. Its own page shows the mark of Claude.',
  relatedDocs: ['docs/mockups/design-chat.md'],
  propSchema: {
    type: 'object',
    additionalProperties: false,
    required: ['agent'],
    properties: { agent: { enum: modelAgentKeys } },
  } as const,
  props: { agent: 'claude' },
  render: (props) => <AgentMark agent={props.agent} />,
  variants: [
    {
      slug: 'codex',
      title: 'Codex',
      description: 'The mark of Codex.',
      props: { agent: 'codex' },
    },
    {
      slug: 'antigravity',
      title: 'Antigravity',
      description:
        'The mark of Antigravity, the agent of the Gemini models: AG, the first two letters of its name, as CL and CX are for Claude and Codex. Screen readers hear "Antigravity".',
      props: { agent: 'antigravity' },
    },
  ],
})
