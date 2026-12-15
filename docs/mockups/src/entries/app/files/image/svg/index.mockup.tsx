import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../../screens/workspaceState'

export const filesImageSvg = defineScreen({
  title: 'SVG drawing',
  description:
    'A press on checkout-flow.svg in All files opened it in the temporary tab, with its picture. The header has the switch between Preview and Source of a Markdown file, and the tab starts in Preview. The drawing keeps its proportions and fits the width and the height of the tab, at its own size or smaller. The zoom bar under it works as for each other picture, but the drawing stays smooth at each zoom, because it is not made of pixels. Copy gives the text of the file, because an SVG file is text. A press on a Markdown image of the file in an answer opens the same tab, as app/file-mentions/answers/svg shows. Its row in the list is marked.',
  rationale:
    'Cal chose option A of SVG decision 1 on 1 December 2026: an SVG file shows as a picture in its tab and in the chat, from the bytes of the file in an image element. In an image element, the browser runs no script of the file and loads no other file, so an SVG file that an agent wrote stays safe to show. The switch keeps the source, because members edit it. An SVG for which the browser gives no size shows at 300 by 150 px.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    banner: 'checks-failed',
    files: 'all',
    focus: 'files',
    tab: 'svg',
    temporary: 'opened',
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'source',
      title: 'SVG source',
      description:
        'A press on Source in the switch showed the text of checkout-flow.svg with line numbers, in the colours of SVG, with its line count in the header. A press on Preview shows the drawing again. A file chip of an answer with a line target, such as checkout-flow.svg:5, opens this view with those lines in view.',
      rationale:
        'A line exists only in the source, so a line target opens Source, as it does for a Markdown file. This is a design call of 1 December 2026.',
      props: { tab: 'svg-source' },
    },
    {
      slug: 'cannot-draw',
      title: 'SVG that does not draw',
      description:
        'checkout-flow.svg has a mistake in its text, so the browser cannot draw it. Preview shows "This drawing cannot show" with "Select Source to see its text." The switch still works, and Source shows the text, so the member can find the mistake. Copy and Download stay in the header.',
      rationale:
        'An SVG file is text, so its tab offers the text in place of a download, as the state of a PNG file that does not draw offers. This is a design call of 1 December 2026.',
      props: { tab: 'svg-not-drawn' },
    },
  ],
})
