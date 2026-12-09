import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

const relatedDocs = [
  'docs/protocol/chat-links.md',
  'docs/protocol/chat-markdown.md',
  'docs/protocol/workspace-links.md',
  'docs/protocol/port-previews.md',
]

export const chatLinks = defineScreen({
  title: 'Links in chat text',
  description:
    'Cal asked whether #482 is ready for review, and the agent answered with the links that a reviewer needs. Each http and https address is a link, in the colour and with the underline of a link in the file preview. The address of the pull request shows as the agent wrote it. The Markdown link shows as its label, in bold as the agent wrote it, and its title gives the whole address. The address alone in code is a link inside its code box, and the name of the key stays code. A press on each of these links opens a new tab. The variants show labels that are addresses, a local address, a sent message, and links in the open work of a turn.',
  relatedDocs,
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, conversation: 'chat-links' },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'label-address',
      title: 'Labels that are addresses',
      description:
        'The agent answered with three Markdown links from the README of the repository. The first shows as its label, “autocomplete endpoint”. The labels of the other two read as addresses: one holds ://, and one starts with www. Each of them names another address than its link, which can happen because sandbox code can shape the text of an agent. So each link shows its real address in place of its label, as a bare address does, and Cal sees where it leads before a press. The title of each link shows a host in another script in its ASCII form.',
      relatedDocs,
      props: { conversation: 'chat-link-labels' },
    },
    {
      slug: 'local-address',
      title: 'Local address',
      description:
        'Cal asked whether the suggestions can be tried. The agent answered with the address of the dev server, http://localhost:3000, as Terminal 1 printed it. The address is a link, and a press opens the Preview tool of this workspace with the preview of port 3000, as app/tools/preview shows. A local address names a server of the cloud computer, not of the computer of the reader. In a read-only chat, a local address stays text, because no server runs there. The tool call line keeps its address as text.',
      relatedDocs,
      props: { conversation: 'chat-link-local' },
      useCasePaths: ['user-flows/open-a-local-server'],
    },
    {
      slug: 'sent',
      title: 'Sent message',
      description:
        'Cal sent a message with the bare address of an older pull request and a Markdown link to a guide. The message shows both as Cal typed them. Each address is a link, and the brackets and the label of the Markdown link stay text. The message box keeps each address as text, because a press there places the caret. The agent starts to work.',
      relatedDocs,
      props: { conversation: 'chat-links-sent' },
    },
    {
      slug: 'work',
      title: 'Links in open work',
      description:
        'The user opened the folded work of a finished turn, and its last message. The first message is closed, and its line starts with its label link, #482. The open message holds a long bare address, which breaks to fit the line. A press on a link opens it, and the line stays open or closed.',
      relatedDocs,
      props: {
        conversation: 'chat-links-in-work',
        fold: 'open-message',
        banner: 'checks-running',
      },
    },
  ],
})
