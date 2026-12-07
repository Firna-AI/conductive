import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../../screens/workspaceState'

export const filesChangesUnavailable = defineScreen({
  title: 'Changes after a failed read',
  description:
    'After the cloud computer resumed, it could not read the files of the branch. Changes keeps the five files that it saved, with their summary and the count of its tab. Under the lists, the amber notice of All files says "The latest list of all files is unavailable", and the notice of Changes follows it: "The latest list of changes is unavailable". Neither notice shows a time. The next complete list of each replaces its saved list, and its notice goes. A phone shows the notices in the Files tab.',
  rationale:
    'File list update decision 2 B, which Cal chose on 7 December 2026: Changes says when its latest list is unavailable, as All files already does, so the two lists behave the same. One read gives both lists, so a failed read marks both, and each list shows its own notice, in the order of the tabs. The notice has the words, the style, and the place of the notice of a failed repair. It shows no time, because the mark carries none.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    banner: 'checks-running',
    files: 'changes',
    focus: 'files',
    tree: 'saved',
    listUpdates: 'changes-unavailable',
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'no-list',
      title: 'No list of changes',
      description:
        'The cloud computer of a new workspace could not read its files, and no list of changes was saved before. Changes says "The list of changes is unavailable" in place of its rows, so the branch does not look unchanged. No notice shows under the lists, as for All files in app/chat/unavailable-files/no-list. The agent still works on the first message.',
      rationale:
        'A design call of 7 December 2026 for file list update decision 2 B: with no saved list, Changes says what All files says in place of its tree, so the two lists behave the same. The state has the quiet style of the other panel states. It offers no action, because the cloud computer sends the complete list after its next successful read.',
      props: {
        workspace: 'saved-carts',
        conversation: 'first-turn',
        banner: 'no-commits',
        tree: 'none',
      },
    },
  ],
})
