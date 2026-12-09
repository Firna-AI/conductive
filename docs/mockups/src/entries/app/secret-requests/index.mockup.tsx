import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../screens/workspaceState'

export const secretRequests = defineScreen({
  title: 'Secret requests',
  description:
    'Cal asked how many saved addresses in production have no postcode. The agent runs a script with PROD_DATABASE_URL, which this session may not use yet, and its tool call line says Running. While the tool call waits, a compact card shows just above the composer: the name of the secret, its description, the reason of the agent, and the command that the agent says it will run, never a value. It offers Deny and Allow for this session. Nothing checks that the agent runs the command, so the card names it as the command that the agent says it will run. The workspace tools put the value only in the environment of the command, and they hide each exact copy of it in the output that the agent reads. A changed or encoded value can still reach the agent and its model provider. Any member who sees the session can answer, so no member sees the card without its choices. The header and the workspace list show Needs input.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, conversation: 'secret-waiting' },
  useCasePaths: ['user-flows/secret-request'],
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
