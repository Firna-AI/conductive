import { defineScreen } from '@mokly/mokly'
import { AccountScreen } from '../../../../../screens/AccountScreen'
import {
  accountGeneral,
  accountSchema,
} from '../../../../../screens/accountState'

export const preferencesMergeQueueModel = defineScreen({
  title: 'Merge queue model',
  description:
    'The Preferences tab after Cal picked Sonnet 5.5 Medium as his merge queue model. Model and effort in the Merge queue section, after New workspaces, shows the saved model, effort, and speed, as the picker of new workspaces does. The section line says "How the merge queue resolves a conflict for you." The helper line under the picker says that a rebase conflict starts a new session with this model, and that Same as default model uses the model of new workspaces. Each change saves at once.',
  rationale:
    'Cal chose E of decision 1 of the merge queue restack model on 10 December 2026: each member chooses a merge queue model, and each restack of the merge queue that meets a conflict starts a new session with the model of the queuer. The session spends the login of the queuer, so the queuer chooses its model. The picker is the model picker of every composer, so the model, the effort, the favourites, and Fast work as they do everywhere else.',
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
  ],
})
