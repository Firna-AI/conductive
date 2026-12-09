import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  largeBranchState,
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const fileMentionList = defineScreen({
  title: 'The list of files',
  description:
    'Cal typed `@` with no query yet. The list shows every file and folder of the branch: folders first, then files, each in the order of their names. A folder at the top of the branch shows no folder after its name. The list scrolls, and it shows at most 100 rows, so a longer query narrows a large tree. The limit keeps a large tree from slowing the message box. An entry whose name hides a secret value stays out of the list, because the message would hold its real path.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, composer: 'mention-start' },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'no-match',
      title: 'Nothing matches',
      description:
        'No name and no path holds `zipcode`, so one line says Nothing matches “zipcode” in place of the rows. The text stays as Cal typed it. The words follow the command palette, which says the same when a search finds nothing. A space or Esc closes the list.',
      props: { composer: 'mention-none' },
    },
    {
      slug: 'loading',
      title: 'Loading',
      description:
        'The file tree of the workspace still loads, as on a phone that opens the chat before Files. One line says Loading files… in place of the rows, and the rows show as soon as the tree arrives. The chat loads the kept files of the workspace while it shows, so the list works on a phone without a visit to Files.',
      props: { composer: 'mention-loading' },
    },
    {
      slug: 'unavailable',
      title: 'No file list',
      description:
        'The cloud computer could not read the files, and the workspace saved no list before. One line says that the list of all files is unavailable, as All files says. With a saved list, the list shows its rows.',
      props: { composer: 'mention-unavailable', tree: 'none' },
    },
    {
      slug: 'limited',
      title: 'A file that the list leaves out',
      description:
        'The branch is large, so All files and this list leave out 18,412 files and folders, such as tsconfig.json at the root. Cal typed `@tsconfig`. One line says Nothing matches “tsconfig”, that some files are not listed, and that Cal can type the path or ask the agent. The line gives the reason and the way on, so Cal does not read the file as deleted. A list with matches shows no such line, because the matches answer the query. A typed path stays text in the message, and the agent reads it. The chips and the links and pictures of an answer use the one tree of All files too, so a path that the tree leaves out gets no chip. A file that a message attaches keeps its chip. The right column shows Changes of the same branch, with its notice, and the pull request bar shows its 2 failed checks, as each page of the large branch does.',
      props: { composer: 'mention-omitted', ...largeBranchState },
    },
  ],
})
