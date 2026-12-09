import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const secretRunInWork = defineScreen({
  title: 'In the work of a turn',
  description:
    'The turn of the count ended, and its work folded. The fold is open: after the first message of the agent, the tool call line of the agent and the card of its run with PROD_DATABASE_URL show at their place among the steps. The run folds as a Mac command card does. Only a late request stays out of the fold.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, conversation: 'secret-in-work', fold: 'open' },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
