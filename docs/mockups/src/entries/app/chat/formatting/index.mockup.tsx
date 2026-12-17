import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

const relatedDocs = ['docs/protocol/chat-markdown.md']

export const chatFormatting = defineScreen({
  title: 'Quotes, rules, and emphasis in replies',
  description:
    'Cal asked what Priya asked for in her review of #482. The agent quotes each of her two comments, with a rule between the two parts of its answer. A quote has a thin line at its left and muted text, and the rule is a thin line across the reply, as in the Markdown preview of a file. The word "stops" shows in italics, and the option that Priya turned down shows with a line through it. The address of her test shows on two lines, where the agent wrote a line-break tag. The bold label "Next:" has weight 700, as bold text has in the file preview, and keeps the colour of the text around it. The variants show the work of a turn, the answer while the agent writes it, marks without a pair, and pictures.',
  relatedDocs,
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, conversation: 'formatting' },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'work',
      title: 'In the work of a turn',
      description:
        'The user opened the folded work of a finished turn, and its last message. The first three messages are closed, so each stays one line, and the steps of the work stay close together. The first line starts with the quote of Priya as its text, in the muted colour of a quote, with its italics. The second line shows its rule as a middle dot, and its line through the option that Priya turned down. The third line shows its table as text, and the line break in a cell as a space. The open message shows its quote with the line at its left, its rule as a line, and the address on two lines.',
      props: { conversation: 'formatting-in-work', fold: 'open-message' },
    },
    {
      slug: 'writing',
      title: 'While the agent writes',
      description:
        'The agent writes the same answer. The bold label at its end has its first ** and not its closing ** yet. The open mark closes at the end of the text, so "Next:" shows in bold at once, without its stars, as in the finished answer on the first screen of this page. A mark that could also close, such as the ** of a file pattern, stays text, so the rest of the text never turns bold.',
      props: { conversation: 'formatting-writing' },
    },
    {
      slug: 'as-typed',
      title: 'Marks without a pair',
      description:
        'The agent answers with marks that have no pair: a ~ before a number, a * between two spaces, and the ** and the * of a file pattern. Each shows as the agent typed it. The <kbd> tags show as text too, because a line-break tag is the only HTML that the chat draws. Other HTML stays text, because sandbox code is untrusted and can shape the text of an agent.',
      props: { conversation: 'marks-as-typed' },
    },
    {
      slug: 'pictures',
      title: 'Pictures in replies',
      description:
        'The agent answers with three pictures. The picture of the guide of the places API is at a web address, so it shows its alt text as a link, and a press opens the picture in a new tab. No picture loads from a web address, because it would make the browser of each reader call a server that sandbox text chose. The copy of the diagram names a path that no file of the workspace has, so it shows its alt text only. The screenshot is a picture file of the workspace, so it shows as its picture, and a press opens the file, as app/file-mentions/answers shows.',
      relatedDocs: [...relatedDocs, 'docs/protocol/chat-links.md'],
      props: { conversation: 'web-images' },
    },
  ],
})
