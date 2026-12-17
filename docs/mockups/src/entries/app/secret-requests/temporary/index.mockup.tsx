import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const temporaryRequest = defineScreen({
  title: 'Temporary request',
  description:
    'The agent asks for MAPBOX_TOKEN, which Acme does not have. The card says that Acme has no secret with this name, and gives the reason. On a computer, the card holds the value field, the choice of how long the value lasts, with 15 minutes chosen, the line about that choice, then Deny and Allow. Allow stays off until a value is typed. On a phone, the card shows Deny and Give a value, which opens a sheet with the field, the choice, and Allow, as app/secret-requests/temporary/value shows. On a phone the card with the field and the choices would not fit the region of the requests, so a sheet holds them. Neither 15 minutes nor This workspace stores an org secret.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, conversation: 'secret-temporary' },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
