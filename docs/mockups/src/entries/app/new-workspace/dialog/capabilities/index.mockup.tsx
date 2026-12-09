import { defineScreen } from '@mokly/mokly'
import {
  emptyDialog,
  NewWorkspaceDialogScreen,
  newWorkspaceDialogSchema,
} from '../../../../../screens/NewWorkspaceDialogScreen'

export const newWorkspaceDialogCapabilities = defineScreen({
  title: 'Capabilities',
  description:
    'The Capabilities icon sits after the attach button at the bottom left of the dialog, and it shows its label on hover. A press opens the control above it, with the same part as on the page: the secrets of Acme with FIGMA_TOKEN pre-approved. A choice belongs to the draft, so the page shows it too. The control covers the message while it is open, so the dialog keeps its size. A browser shows no Mac access part. The phone view is the New workspace page with the control as a sheet, because a phone always opens the page.',
  relatedDocs: [],
  propSchema: newWorkspaceDialogSchema,
  props: { ...emptyDialog, draft: 'message', capabilities: 'open' },
  render: (props, context) => (
    <NewWorkspaceDialogScreen state={props} viewport={context.viewport} />
  ),
})
