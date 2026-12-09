import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../screens/workspaceState'

export const capabilities = defineScreen({
  title: 'Capabilities of a workspace',
  description:
    'Cal pressed the Capabilities icon beside the paperclip in Checkout address autocomplete, in a browser. The control opens above the icon, with the Secrets part of New workspace. Secrets lists each secret of Acme with its checkbox: FIGMA_TOKEN is pre-approved, and SENTRY_AUTH_TOKEN is for all agents. This session lists each approval of the open session with who allowed it and when: PROD_DATABASE_URL, which Cal allowed. It hides the approval of FIGMA_TOKEN, because the workspace pre-approves that secret, and the approval of VERCEL_TOKEN, which belongs to another session. Values for this workspace lists the value of MAPBOX_TOKEN that Priya gave. Each approval and each value has Remove. Every member can make these changes. A browser shows no Mac access part, because the switch belongs to one Mac, and a switch in a browser would change nothing. The Mac app shows the switch of Mac access of its Mac, as mac-app/capabilities shows. On a phone, Capabilities in the menu of the + button opens the control as a sheet, as app/capabilities/menu shows. A change in the control gives a note in the chat of each session whose facts it changes, as app/capabilities/changed shows.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, composer: 'capabilities' },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
