import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const attachmentsOpen = defineScreen({
  title: 'Open a sent screenshot',
  description:
    'Cal pressed the chip of the screenshot in the sent message. Its copy in the cloud computer opens in the temporary tab, whose title shows in italics. The tab shows the picture of the screenshot. The picture keeps its proportions and fits the width and the height of the tab. The header gives the path of the copy, with Download, and Copy is off. All files lists the copy, as it lists the other files of the context folder. On a phone, the copy opens as a page of Files.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    conversation: 'sent-files',
    composer: 'empty',
    tab: 'attachment',
    temporary: 'opened',
    focus: 'files',
  },
  useCasePaths: ['user-flows/drop-a-file'],
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
