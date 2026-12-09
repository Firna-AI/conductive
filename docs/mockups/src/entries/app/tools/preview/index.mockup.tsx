import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const portPreview = defineScreen({
  title: 'Port preview',
  description:
    'Port 3000 of the sandbox in its Preview tab of the centre row, after the sessions and the files. The page shows in a centre tab, because a frame in the tools panel is too small to use. Port 6006 has its own Preview tab beside it. Each tab shows the globe icon and the label of its port. A bar over the page holds Reload, which loads the page again, and Open, which shows the same preview in a new tab, where the previewed app can keep its cookies. The spoken name of Open is "Open in new tab". Only a Preview tab has this bar. The Preview tool in the tools panel has no bar on desktop. It lists each port, also the ports that have a tab, and the row of port 3000 is the current one. A click on a port shows its tab, or opens a new one. Nothing in the tool ends a preview, and nothing shows the time left. A preview stays open until the cloud computer stops, 24 hours pass, or an agent closes it. The app then opens a new one when its tab shows again, with no notice. A phone has no Preview tab in its row, so its Preview page keeps the page in a frame, with the tabs of the open previews, "+", Reload, and Open. Each tab there shows the port and the name of its server, cut to 10 characters, such as "storybook…". The tooltip and the spoken name of a tab give the port, the full name, and the folder. The Preview tabs behind a session, and after a Close, are at app/tools/preview-tab.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    conversation: 'running',
    banner: 'none',
    tool: 'preview',
    ports: 'open',
    tab: 'preview',
    focus: 'tool',
  },
  useCasePaths: [
    'user-flows/open-a-local-server',
    'user-flows/open-a-terminal-link',
  ],
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'detected',
      title: 'Detected servers',
      description:
        'No preview is open. The port form lists the servers that the runner detects, in the order of their ports. Each row is a button with the port, the program name, and the folder. The folder tells the two astro dev servers apart. The list fills the panel from its top and scrolls, because the panel is short and a report can hold 64 servers. A folder that does not fit keeps its end, after "…". A click opens the preview of the port in a new Preview tab of the centre row on desktop, and on the Preview page of a phone. The smaller Other port row opens any other port. The list after a failed repair is at app/tools/preview-repair.',
      props: { ports: 'detected', tab: 'session' },
    },
    {
      slug: 'no-servers',
      title: 'No server yet',
      description:
        'The runner reports no server. The form says where servers show, and asks the user to start one in the terminal or to ask the agent. The port field stays.',
      props: { ports: 'no-servers', tab: 'session' },
    },
    {
      slug: 'no-report',
      title: 'No report',
      description:
        'The app has no report of the servers, as for a sandbox whose runner does not report ports. The form shows only the port field, and the user types a port. An update of the cloud computer software gives such a sandbox a newer runner, which reports its servers.',
      movedFrom: 'app/tools/preview-empty',
      props: { ports: 'no-report', tab: 'session' },
    },
    {
      slug: 'another-port',
      title: 'Another port',
      description:
        'On a phone, after "+", the tabs of the open previews stay, and no tab is current. The port form lists the servers that have no preview yet, so ports 3000 and 6006 leave the list. The desktop tool always lists each port, so it has no "+", and it shows the same screen as the open preview.',
      props: { ports: 'adding' },
    },
  ],
})
