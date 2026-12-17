import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const hiddenDesktop = defineScreen({
  title: 'Hidden Desktop',
  description:
    'The live desktop of the sandbox, where the agent uses a browser. The app hides Desktop, because its stream is not reliable yet. No tab or palette action opens this view, so no tab shows as selected. This page keeps the design of the view for the return of Desktop.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    conversation: 'running',
    banner: 'none',
    tool: 'desktop',
    focus: 'tool',
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
