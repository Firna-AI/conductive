import { defineScreen } from '@mokly/mokly'
import { AccountScreen } from '../../../../../screens/AccountScreen'
import {
  accountGeneral,
  accountSchema,
} from '../../../../../screens/accountState'

export const modelFavouritesHidden = defineScreen({
  title: 'A hidden favourite',
  description:
    'The Claude login of Cal runs on Cal\'s proxy, whose model list does not name Fable 5.1. The picker of Fable 5.1 Low is greyed, and the line under it says "Hidden from the model menu, because your endpoint does not list Fable 5.1." The line gives the reason, so Cal can remove the favourite. Preferences does not grey a favourite that only the list of an org endpoint hides, because only an admin sees that list. The handle still moves the row, and × still removes it. The picker still changes the favourite, so a pick of a model that the list names shows it in the menu again. The favourite stays saved, and the menu also shows it again when the list names Fable 5.1.',
  relatedDocs: [],
  propSchema: accountSchema,
  props: { ...accountGeneral, tab: 'preferences', ownEndpoint: 'unlisted' },
  render: (props, context) => (
    <AccountScreen state={props} viewport={context.viewport} />
  ),
})
