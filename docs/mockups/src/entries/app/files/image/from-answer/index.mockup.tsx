import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../../screens/workspaceState'

export const filesImageFromAnswer = defineScreen({
  title: 'Screenshot from an answer',
  description:
    'A press on the picture of the screenshot in the answer of app/file-mentions/answers opened after.png in the temporary tab, at the end of the row. A press on its chip opens the same tab. The tab shows the whole screenshot, with the list of suggestions under the postcode field, so the answer can keep its picture small. The right column keeps Changes, as before the press. On a phone, the screenshot opens as a page of Files.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    focus: 'files',
    temporary: 'opened',
    banner: 'ready-to-merge',
    conversation: 'file-answer',
    files: 'changes',
    tab: 'screenshot',
  },
  useCasePaths: ['user-flows/open-a-file-from-an-answer'],
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
