import { defineScreen } from '@mokly/mokly'
import {
  NewWorkspaceScreen,
  newWorkspaceForm,
  newWorkspaceSchema,
} from '../../../../screens/NewWorkspaceScreen'

export const newWorkspaceFast = defineScreen({
  title: 'Fast mode',
  description:
    'New workspace with the model menu open and Fast on. The menu lists the favourites first, then All models, Effort, and the Fast switch, as in a session. No favourite is marked, because none is Opus 5.5 High with Fast on. The workspace has no session yet, so no favourite opens a new session, and none shows the external link icon. The first message then runs fast, and so does the session that it starts. The Fast row shows no key here, because the key of Fast mode works only where a session tab shows.',
  relatedDocs: [],
  propSchema: newWorkspaceSchema,
  props: { ...newWorkspaceForm, modelMenu: 'open-fast' },
  render: (props, context) => (
    <NewWorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
