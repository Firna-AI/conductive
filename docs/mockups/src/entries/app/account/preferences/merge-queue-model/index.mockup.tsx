import { defineScreen } from '@mokly/mokly'
import { AccountScreen } from '../../../../../screens/AccountScreen'
import {
  accountGeneral,
  accountSchema,
} from '../../../../../screens/accountState'

export const preferencesMergeQueueModel = defineScreen({
  title: 'Merge queue model',
  description:
    'The Preferences tab after Cal picked Sonnet 5.5 Medium as his merge queue model. Model and effort in the Merge queue section, after New workspaces, shows the saved model, effort, and speed, as the picker of new workspaces does. The section line says "How the merge queue rebases the pull requests that you add." The helper line under the picker says that each rebase of the merge queue on a pull request that Cal added starts a new session with this model, and that Same as default model uses the model of new workspaces. Each change saves at once. Its saved states show the menu with "Same as default model" first, the menu while the picker follows the default model, and a failed save.',
  rationale:
    'Cal chose E of decision 1 of the merge queue restack model on 10 December 2026: each member chooses a merge queue model, and each restack turn of the merge queue starts a new session with the model of the queuer. The session spends the login of the queuer, so the queuer chooses its model. The picker is the model picker of every composer, so the model, the effort, the favourites, and Fast work as they do everywhere else.',
  relatedDocs: ['docs/mockups/design-model-menu.md'],
  propSchema: accountSchema,
  props: {
    ...accountGeneral,
    tab: 'preferences',
    mergeQueueModel: 'saved',
  },
  render: (props, context) => (
    <AccountScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'menu',
      title: 'Back to the default model',
      description:
        'The menu of Model and effort in the Merge queue section is open. "Same as default model" comes first, above a line, then the favourites with Sonnet 5.5 Medium marked, All models, and Effort. Sonnet 5.5 offers no fast mode, so the menu has no Fast switch. A press on "Same as default model" clears the saved model, and the picker reads "Same as default model" again, as app/account/preferences shows. The picker sits low on the page, so the menu opens above it.',
      rationale:
        'The merge queue model follows the default model of new workspaces until the member picks one, from the design calls of 10 December 2026. One row at the top of the same menu takes the member back, so the setting needs no second control. A menu opens on the side of its picker with more room, as app/chat/menu-placement says.',
      props: { modelMenu: 'merge-queue' },
    },
    {
      slug: 'menu-same',
      title: 'Menu of the default model',
      description:
        'The merge queue model is "Same as default model", and the menu of Model and effort in the Merge queue section is open. "Same as default model" comes first and is marked, above a line, then the favourites with none marked, and All models. The menu has no Effort and no Fast. A pick of a favourite saves that favourite, and a pick in All models saves that model with the effort and fast mode of the default model where the model offers them.',
      rationale:
        'While the picker follows the default model, the default model sets the effort and fast mode, so the menu marks only "Same as default model" and shows no Effort and no Fast, from the design calls of 10 December 2026. The picker sits low on the page, so the menu opens above it.',
      props: { mergeQueueModel: 'same', modelMenu: 'merge-queue' },
    },
    {
      slug: 'not-saved',
      title: 'Not saved',
      description:
        'Cal picked GPT-6.1 Sol High, and the save failed. The picker keeps Sonnet 5.5 Medium, the saved model, and the error between the picker and the helper line says "The model wasn\'t saved. Try again." The next pick tries again.',
      rationale:
        'Each change saves at once, so the section has no Save. A failed save keeps the saved model, so the tab never shows a model that the account does not hold. The error sits under the picker, as the error of the choice of how New workspace opens does, and its words follow the other errors of Preferences, from the design calls of 11 December 2026.',
      props: { save: 'merge-queue-failed' },
    },
  ],
})
