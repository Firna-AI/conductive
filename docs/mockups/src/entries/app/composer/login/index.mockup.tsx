import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const composerLogin = defineScreen({
  title: "Another member's login",
  description:
    'Priya, a member of Acme, opens a session that Cal started, while the turn of Cal runs. Cal turned on the switch that lets other members use the Claude login. The bar of the composer box says "Cal\'s login" after the model picker. So a message of Priya spends the login of Cal, and it joins the running turn. The name sits in the bar, so the box keeps its place. On a phone, one + button holds Attach files and Capabilities, and Stop shows only its icon, so the model and the label stay readable also at 360 px. When the bar is still too narrow, the effort of the picker gives way first, then the name, each with an ellipsis. In a session of Priya, the bar names no login, because her own login tells her nothing new.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    composer: 'attachments',
    viewer: 'member',
    conversation: 'running',
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
