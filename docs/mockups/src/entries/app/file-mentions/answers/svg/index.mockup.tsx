import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../../screens/workspaceState'

export const fileMentionAnswersSvg = defineScreen({
  title: 'SVG drawing',
  description:
    'The agent drew the steps of the checkout as public/checkout-flow.svg, and its answer names the file as the Markdown image `![Checkout flow](public/checkout-flow.svg)`. The image shows as a small picture of the drawing, as the image of a screenshot does: it keeps its proportions and fits the width of the answer, up to a height of 240 px. Its alternative text is the label, Checkout flow, and its title is the path. A press on the picture opens the drawing in the file tab, in Preview, as app/files/image/svg shows. While the cloud computer does not run, the image shows as the link Checkout flow.',
  rationale:
    'Cal chose option A of SVG decision 1 on 1 December 2026: the chat shows an SVG file as a picture, from the bytes of the file in an image element, as for each other picture file. In an image element, the browser runs no script of the file and loads no other file.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, conversation: 'svg-answer' },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
