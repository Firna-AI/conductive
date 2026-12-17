import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const composerNotShared = defineScreen({
  title: 'Login not shared',
  description:
    'Cal started Address autocomplete, and the switch under the Claude login of Cal is off. The switch starts off for a Claude subscription and on for an API key. The turn of Cal runs. Priya opens the session and writes a message. The notice over the composer says that the message starts a new session, because the Claude login of Cal is for the messages of Cal only. The bar names no login, because the message runs on the own login of Priya. Cal sees no notice in this session, because it runs on the own login of Cal. Stop still ends the turn of Cal, and the message does not steer it. Send opens the new session, as app/sessions/linked shows.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    viewer: 'member',
    composer: 'not-shared',
    conversation: 'running',
    banner: 'none',
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
