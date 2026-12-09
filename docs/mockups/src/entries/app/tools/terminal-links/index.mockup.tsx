import { defineScreen } from '@mokly/mokly'
import { reportHost } from '../../../../fixtures/terminal'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const terminalLinks = defineScreen({
  title: 'A link in the terminal',
  description:
    'The mouse pointer is on the local address of the dev server. The address shows an underline and the hint "⌘-click to open". On Windows and Linux the hint says "Ctrl+click to open". A plain click opens no link, because it starts a selection. A ⌘-click opens the Preview tool at port 3000, as a click on a detected server does. Any other web address opens in a new browser tab. A phone shows no underline and no hint, because it has no pointer. A tap on a link opens it there.',
  relatedDocs: [],
  useCasePaths: ['user-flows/open-a-terminal-link'],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    conversation: 'running',
    banner: 'none',
    tool: 'terminal',
    terminals: 'link',
    focus: 'tool',
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'labelled',
      title: 'A link with a label',
      description: `A test reporter prints a link as the label "Open the HTML report". The hint names the host of its real address, ${reportHost}, before the ⌘-click, because a label can hide where a link leads. No browser dialog asks first, because it adds a step to each such link.`,
      props: { terminals: 'labelled-link' },
    },
  ],
})
