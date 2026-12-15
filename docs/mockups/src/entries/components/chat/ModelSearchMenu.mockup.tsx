import { defineComponent } from '@mokly/mokly'
import { ModelSearchMenu } from '../../../components/chat/ModelSearchMenu'
import { modelEntries } from '../../../components/chat/pickers'
import { agentKeys, defaultChoice } from '../../../fixtures/agents'
import { modelSearches, openCodeChoice } from '../../../fixtures/modelLists'
import { menuSchema } from '../common/menuEntries'

/** Where the submenu opens: beside its picker on a phone, or at a point. */
const placements = [
  'below-start',
  'below-end',
  'above-start',
  'above-end',
  'point',
] as const

/** The rows of the OpenCode models in a session of Claude, for a search. */
function openCodeRows(query: string) {
  return modelEntries(defaultChoice, 'opencode', {
    sessionAgent: 'claude',
    query,
  })
}

/**
 * The submenu of the models of one agent with its search, registered with
 * Mokly. Its pages show the OpenCode list, a search with a match, and a
 * search with no match.
 */
export const modelSearchMenu = defineComponent({
  slug: 'model-search-menu',
  title: 'Model search menu',
  description:
    'The submenu of the models of one agent in All models, when its list is long: a search field at its top, then each model whose name holds the words of the search, which scroll under it. With no match, a line says "No model matches" with the words. On a phone the submenu shows in place of the menu, with Back and the name of the agent above the search. Its own page shows the OpenCode models in a session of Claude, so each one opens a new session.',
  relatedDocs: ['docs/mockups/design-model-menu.md'],
  propSchema: {
    type: 'object',
    additionalProperties: false,
    required: ['agent', 'query', 'entries', 'placement'],
    properties: {
      agent: { enum: agentKeys },
      /** The words in the search field. */
      query: { type: 'string' },
      /** The rows of the models that hold the words. */
      entries: menuSchema.properties.entries,
      /** The rows above the search on a phone: Back and the agent. */
      head: menuSchema.properties.entries,
      placement: { enum: placements },
    },
  } as const,
  props: {
    agent: 'opencode',
    query: '',
    entries: openCodeRows(''),
    placement: 'point',
  },
  render: (props) => (
    <ModelSearchMenu
      agent={props.agent}
      entries={props.entries}
      head={props.head}
      placement={props.placement}
      query={props.query}
    />
  ),
  variants: [
    {
      slug: 'search',
      title: 'Search with a match',
      description: `The words "${modelSearches.match}" keep the two Kimi models, and the current model of an OpenCode session stays marked.`,
      props: {
        query: modelSearches.match,
        entries: modelEntries(openCodeChoice, 'opencode', {
          sessionAgent: 'opencode',
          query: modelSearches.match,
        }),
      },
    },
    {
      slug: 'no-match',
      title: 'No match',
      description: `No model holds the words "${modelSearches.none}", so one line says so in place of the rows.`,
      props: { query: modelSearches.none, entries: [] },
    },
  ],
})
