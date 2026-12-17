import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../../screens/workspaceState'

export const suspendedOrgWorkspace = defineScreen({
  title: 'Workspace of a suspended org',
  description:
    "Cal, an admin of Acme, opens a workspace after the operator suspended Acme. The chat history stays. The session tabs still close and reopen from the history, so every chat stays readable. The bar in place of the composer shows the refused start with the words of the org: the org is suspended, and questions go to the abuse address. The bar promises only the chat history, because the disk can expire while the org is suspended. The files and the tools say that the sandbox can't start. Cal cannot send a message, start or rename a session, change the owner, or archive the workspace.",
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, sandbox: 'refused', org: 'suspended' },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'archived',
      title: 'Archived workspace',
      description:
        'An archived workspace of Acme after the operator suspended Acme. The app still keeps its cloud computer, as in app/archive, but the bar offers no Restore, and no row of the Archived group offers it. The bar still gives the day when the workspace leaves the list, 19 November, because a suspended org removes its workspaces after their 14 days, as any org does. The notice of the org, with the abuse address, is above the bar. The chat history stays read-only, and the workspace shows no files and no tools.',
      props: { sandbox: 'archived', banner: 'merged' },
    },
    {
      slug: 'files',
      title: 'Files on a phone',
      description:
        "The Files tab of the workspace on a phone, after the operator suspended Acme. The panel says that the sandbox can't start, with the words of the org: the org is suspended, and questions go to the abuse address. The Terminal and Preview tabs show the same panel. A phone shows the bar only on the Chat tab, so each panel shows the whole refusal. A desktop keeps its short panels, because the bar is beside them.",
      props: { focus: 'files' },
    },
  ],
})
