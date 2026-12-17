import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../screens/workspaceState'

export const app = defineScreen({
  title: 'App',
  description:
    'A ready workspace with two agent sessions and one open file: the finished session, the changed files, and a pull request that is ready to merge. The file lists stay beside the chat, so the user sees the files change while the agent works.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: readyWorkspace,
  useCasePaths: [
    'user-flows/reopen-stopped-workspace',
    'user-flows/create-workspace-dialog',
    'user-flows/open-workspace-from-palette',
  ],
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
