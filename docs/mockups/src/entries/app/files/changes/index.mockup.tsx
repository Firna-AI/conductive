import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const filesChanges = defineScreen({
  title: 'Changes',
  description:
    'The files that the branch changes against the default branch, under a summary: the number of changed files and the lines that they add and remove. A press on a changed file opens its diff in the temporary tab, and a double-click on its row keeps the tab. The child page shows Changes of a large branch, which leaves out files.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    banner: 'checks-failed',
    files: 'changes',
    focus: 'files',
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
