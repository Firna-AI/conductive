import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../../screens/workspaceState'

export const chatWakesOtherWorkspace = defineScreen({
  title: 'A session of another workspace',
  description:
    'Address autocomplete asked the session of Saved carts to fill a restored address and to wait for the checks of its branch, and watched that turn. The checks still ran at the time limit of background work, so the turn of Saved carts finished with an end reason. The line says "A turn finished in", then the session chip of Saved carts, with W-402, the label of the other workspace, and its state mark. The end reason follows after a dot: "Background work stopped at the time limit". The new turn reads that session.',
  relatedDocs: [
    'docs/protocol/session-calls.md',
    'docs/protocol/secret-late-answers.md',
  ],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    conversation: 'wake-other-workspace',
    banner: 'none',
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
