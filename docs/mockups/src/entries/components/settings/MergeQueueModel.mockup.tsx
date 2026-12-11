import { defineComponent } from '@mokly/mokly'
import { MergeQueueSection } from '../../../components/settings/MergeQueueModel'
import {
  mergeQueueModelName,
  sameAsDefaultModel,
} from '../../../../../../src/ui/components/settings/mergeQueueModelCopy'
import { mergeQueueChoice } from '../../../fixtures/agents'
import { placedModelMenu } from '../chat/PlacedModelMenu.mockup'

/** The Merge queue section of Preferences, registered with Mokly. */
export const mergeQueueSection = defineComponent({
  slug: 'merge-queue-section',
  title: 'Merge queue section',
  description:
    'The Merge queue section of Preferences, after New workspaces: Model and effort, the model of each session that the merge queue starts to resolve a rebase conflict, with a helper line under the picker. The picker reads "Same as default model" until the member picks a model. Each change saves at once. The open menu of the picker lies above the page, at the picker, so the box of the page does not cut it. Its own page shows "Same as default model".',
  relatedDocs: ['docs/mockups/design-model-menu.md'],
  propSchema: {
    type: 'object',
    additionalProperties: false,
    required: ['model'],
    properties: {
      /**
       * The merge queue model: the same as the default model, or a model
       * that the member saved.
       */
      model: { enum: ['same', 'saved'] },
      /** The picker is open. */
      menuOpen: { type: 'boolean' },
      /**
       * The page of the part draws the open menu at the picker. A screen
       * draws the menu above the page, so only the own pages pass it.
       */
      drawMenu: { type: 'boolean' },
    },
  } as const,
  props: { model: 'same' },
  render: (props) => (
    <>
      <MergeQueueSection
        menuOpen={props.menuOpen === true}
        model={props.model}
      />
      {props.menuOpen && props.drawMenu ? (
        <placedModelMenu.Component
          choice={mergeQueueChoice}
          followLabel={sameAsDefaultModel}
          label={mergeQueueModelName}
          moklyInstance="merge-queue-model-menu"
          placement="below"
        />
      ) : null}
    </>
  ),
  variants: [
    {
      slug: 'saved',
      title: 'Saved model',
      description:
        'The member picked Sonnet 5.5 Medium, so the picker shows that model and its effort.',
      props: { model: 'saved' },
    },
    {
      slug: 'menu',
      title: 'Menu open',
      description:
        'The saved Sonnet 5.5 Medium, with the menu open below the picker: "Same as default model" first, above a line, then the favourites with the saved one marked, All models, and Effort. Sonnet 5.5 offers no fast mode, so the menu has no Fast switch.',
      props: { model: 'saved', menuOpen: true, drawMenu: true },
    },
  ],
})
