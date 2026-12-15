import { defineComponent } from '@mokly/mokly'
import type { PickerPlacement } from '../../../components/chat/FavouritesMenu'
import { ModelPicker } from '../../../components/chat/ModelPicker'
import { agentKeys, defaultChoice } from '../../../fixtures/agents'
import { noFavourites } from '../../../fixtures/favourites'
import { pickerChoiceSchema } from '../workspaces/workspaceSchemas'
import { allModelsSchema, loginModelsSchema } from './pickerSchemas'

/** Where the menu of the picker opens, as `PickerPlacement` lists them. */
const placements = [
  'below-start',
  'below-end',
  'above-start',
  'above-end',
] as const satisfies readonly PickerPlacement[]

/**
 * The picker of the model and the effort, registered with Mokly. Its pages
 * show the picker, fast mode, and the menu open: with the favourites, with
 * All models, with the submenu of Effort, and with no favourite. The
 * screens of `app/model-favourites/all-models` show the models of each
 * agent, and `modelSearchMenu` the search of a long list.
 */
export const modelPicker = defineComponent({
  slug: 'model-picker',
  title: 'Model picker',
  description:
    'One picker for the model and the effort of the next message, such as "Opus 5.5 High". The effort shows in a muted colour, and so does "Fast" after it while fast mode is on. Its menu lists the favourites of the viewer first, each with the mark of its agent, then All models, which opens the list of the agents, Claude, Codex, and OpenCode, each with the submenu of its models, then Effort, which shows the current effort and opens the submenu of the efforts, then Fast. A long list of models has a search. With no favourite, the menu starts with All models. In a session with messages, a model or a favourite of another agent opens a new session. A screen can supply an open menu in place of the model menu, such as nothing where the screen draws the menu above the page. A picker that follows another choice, such as the merge queue model, can show words such as "Same as default model" in place of the choice. Its own page shows the default choice.',
  relatedDocs: ['docs/mockups/design-model-menu.md'],
  propSchema: {
    type: 'object',
    additionalProperties: false,
    required: ['choice'],
    properties: {
      choice: pickerChoiceSchema,
      /** The menu is open. */
      open: { type: 'boolean' },
      /** Where the menu opens. */
      placement: { enum: placements },
      /** The agent of a session with messages. */
      sessionAgent: { enum: agentKeys },
      /** The models that the menu leaves out. */
      hiddenModels: { type: 'array', items: { type: 'string' } },
      /** The models that only the model lists of the logins name. */
      loginModels: loginModelsSchema,
      /** The picker of a session tab, whose Fast row shows its key. */
      fastKey: { type: 'boolean' },
      /**
       * The favourites of the menu, by default those of the viewer. With
       * none, the menu starts with All models.
       */
      favourites: { type: 'array', items: pickerChoiceSchema },
      /** The open level of All models. */
      allModels: allModelsSchema,
      /** The words in the search of a long list of models. */
      search: { type: 'string' },
      /** The submenu of Effort is open. */
      effort: { type: 'boolean' },
      /** The name of the picker for a screen reader. */
      name: { type: 'string' },
      /**
       * The words in place of the choice while the picker follows another
       * choice, such as "Same as default model".
       */
      followLabel: { type: 'string' },
    },
  } as const,
  slots: ['menu'],
  props: { choice: defaultChoice },
  render: (props) => (
    <ModelPicker
      allModels={props.allModels}
      choice={props.choice}
      effort={props.effort}
      fastKey={props.fastKey}
      favourites={props.favourites}
      followLabel={props.followLabel}
      hiddenModels={props.hiddenModels}
      loginModels={props.loginModels}
      menu={props.menu}
      name={props.name}
      open={props.open}
      placement={props.placement}
      search={props.search}
      sessionAgent={props.sessionAgent}
    />
  ),
  variants: [
    {
      slug: 'fast',
      title: 'Fast mode',
      description: 'Fast mode is on, so "Fast" follows the effort.',
      props: { choice: { ...defaultChoice, fast: true } },
    },
    {
      slug: 'open',
      title: 'Menu open',
      description:
        'The menu below the picker: the favourites of the viewer, the current one marked, then All models, Effort with the current effort, and Fast.',
      props: { open: true, placement: 'below-start' },
    },
    {
      slug: 'all-models',
      title: 'All models open',
      description:
        'The submenu of All models beside the menu, level with its row: the agents, each with its mark and the arrow of its submenu.',
      props: { open: true, placement: 'below-start', allModels: 'agents' },
    },
    {
      slug: 'effort',
      title: 'Effort open',
      description:
        'The submenu of Effort beside the menu, level with its row, with the efforts of the current model and the current effort marked. The Effort row shows the current effort in the muted colour.',
      props: { open: true, placement: 'below-start', effort: true },
    },
    {
      slug: 'no-favourites',
      title: 'No favourites',
      description:
        'The menu with no favourite, as the picker of a Favourites row shows it: All models first, then Effort and Fast.',
      props: { open: true, placement: 'below-start', favourites: noFavourites },
    },
  ],
})
