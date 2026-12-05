import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const filesTooLarge = defineScreen({
  title: 'File over the read limit',
  description:
    'A press on addresses.csv in the prisma folder of All files opened it in the temporary tab. The file is 5.3 MB, over the read limit of 5 MB of a file tab, so the tab shows none of its text. A notice takes its place: "Download this file to open it", then "Files up to 5 MB open here. This one has 5.3 MB.", with Download. The header has Download beside the path too, and Copy is off, because the page holds no text of the file. A press on either Download saves the whole file. A browser saves it in its download list. The Mac app asks where to save it, and shows the progress on its Dock icon. Its row in the list is marked. A picture over the read limit shows the same notice, and so does the source of an HTML file over the limit. While the cloud computer is stopped, the state of the cloud computer with Resume takes the place of the notice, and the header has no Download, because a tab keeps only a file that it shows. On a phone the file opens as a page of the Files tab, which leads back to All files.',
  rationale:
    'Cal opened a file of 5.3 MB on 4 December 2026 and asked to download a file of any size. Cal chose option A of download decision 1 on 5 December 2026: the Worker streams each download from the cloud computer, with no size limit. The plan applies option D of download decision 2 from the answer of Cal of the same day, that a download must work safely in the Mac app and in the browser. So a browser saves the file in its download list, and the Mac app saves it through a save dialog. The view of a file keeps its read limit, so the notice keeps its size line. The title leads with Download, as the notice of a binary file does, and the size line under it gives the reason, so the limit stays out of the title. A design call of 5 December 2026 shows Download in the notice and in the header, because the notice of a binary file already pairs its words with Download. Copy stays off, because Copy needs the text of the file in the page. Another design call of that day keeps the rule of a stopped cloud computer, because a tab reads nothing while the cloud computer does not run.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    banner: 'checks-failed',
    files: 'all',
    focus: 'files',
    tab: 'too-large',
    temporary: 'opened',
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'not-started',
      title: "The download didn't start",
      description:
        'A press on Download did not start the download: the check before it found no file, or the cloud computer did not answer. The header says "The download didn\'t start. Try again." before Copy, in the colour of an error. Download stays in the header and in the notice, so a press on either tries again. On a phone the line takes its own line at the end of the header, under the path and the actions. Nothing else on the page changes.',
      rationale:
        'A browser shows the page no error of a download that it starts, so the app checks the file first, from a design call of 5 December 2026. The check gives this line for a file that moved or was deleted, and for a cloud computer that does not answer. An older Worker without the check gives it too. The words are the line that the header shows today after a failed download. On a phone that line beside the path left room for only the first letter of the path, so a design call of the same day gives it its own line, as Reload and Open of an HTML page have. A download that stops after it starts shows in the download list of the browser. The Mac app then shows the message "The download didn\'t finish. Try again."',
      props: { tab: 'too-large-not-started' },
    },
  ],
})
