import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  largeBranchState,
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const filesLimited = defineScreen({
  title: 'All files of a large branch',
  description:
    'The branch of Checkout address autocomplete recorded the address answers of its tests again, so it holds 68,412 files and folders. All files lists 50,000 of them. A row at the top of the list says "18,412 files and folders are not listed. Find them in the terminal, or ask the agent." The row stands at the top, because it tells how to read the whole list. It names the count of the list, never the limit. The count comes from the list, and it counts each folder too. The row stays in view while the tree scrolls. The changed files and their folders stay in the list, with their marks. The context folder gets up to 5,000 of the remaining places, or more when the other entries leave places free. The other entries follow in path order, so the end of tests/fixtures and tsconfig.json at the root stay out. A link to a file that the list leaves out still opens it. The Changes tab counts the whole change of 2,243 files, and leads to the Changes of the same branch.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    ...largeBranchState,
    files: 'all',
    focus: 'files',
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'unavailable',
      title: 'Saved list of a large branch',
      description:
        'After the cloud computer resumed, it could not read the files of the branch. All files keeps the limited list that it saved, with its count. The row at the top still says that 18,412 files and folders are not listed, and the amber notice under the lists says "The latest list of all files is unavailable", with no time. The first notice counts the list that shows, and the second says that a newer list did not come, so the two do not conflict. The next complete list replaces both the rows and the count, also when its count is zero.',
      props: { tree: 'saved' },
    },
  ],
})
