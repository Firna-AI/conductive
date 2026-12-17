import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const lateRequest = defineScreen({
  title: 'Late request',
  description:
    'Nobody answered PROD_DATABASE_URL within 90 seconds. A request waits at most 90 seconds, because Claude stops a shell command after 2 minutes by default. The tool call of the agent ended without a run, the agent said that it waits for a member, and the turn ended. The card left the composer and stays as a widget at its place in the chat, with the command that the agent says it will run, Deny, and Allow for this session. Its line says that the agent stopped waiting and that Allow tells it in a new turn. The work before it folds, with the tool call line, and the widget stays in view, so a member finds it. The workspace keeps Needs input.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, conversation: 'secret-late' },
  useCasePaths: ['user-flows/secret-request'],
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
