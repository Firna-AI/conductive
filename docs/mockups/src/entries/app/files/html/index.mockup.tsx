import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const filesHtml = defineScreen({
  title: 'HTML preview',
  description:
    'A press on report.html in the context folder of All files opened it in the temporary tab, at the end of the row, in Preview. An agent wrote the report as a web page. The page shows in a frame under the header, as a browser draws it, with its own styles and the bars that its script draws. The frame loads the page from the preview domain, as a port preview does, so its scripts never run on the site of the app. The frame and Open load the page at the path of its file, so its relative addresses work. The page can load each regular file of the repository folder outside .git, through links that stay inside the folder. A file whose own name starts with a dot, such as .env, does not load, and neither does a link whose target is such a file. The header has Download beside the path, then Reload, Open, Copy, and the switch between Preview and Source. Reload loads the page again. Open shows the page in a new browser tab, and its spoken name is "Open in new tab". The row of report.html is marked in the open context folder. Git ignores that folder, so the row has no mark of a change. On a phone the file shows as a page of the Files tab, with the page in the frame. Reload and Open take a second line of its header, right above the page, so the first line keeps the path and the actions on the file.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    banner: 'checks-failed',
    files: 'all',
    focus: 'files',
    tab: 'html',
    temporary: 'opened',
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'source',
      title: 'Source',
      description:
        'The switch shows Source. The text of report.html shows with line numbers and the syntax colours of HTML, as a code file shows: comments, quoted values, and numbers have their own colours. The header gives the line count in place of Reload and Open, because no page shows. The switch keeps the view of the tab, as for a Markdown file. A file chip with lines opens Source.',
      props: { tab: 'html-source' },
    },
    {
      slug: 'opening',
      title: 'Opening the preview',
      description:
        'From the press until the page loads, the tab shows one wait: first while the app opens the preview of the files, then while the frame loads the page. The frame shows the page that shows while a preview opens, as app/tools/preview-opening draws it: the logo tile, a turning ring, and "Opening preview". Each load of the frame starts at the launch address of the preview, so that page shows while the browser gets its grant. The page fades in after a short wait, so a fast open shows no flash. Reload shows in the header for the whole wait, because a page opens. Open shows once the preview of the files exists, as here, while the frame loads the page, because Open needs its launch address. The page of the file takes its place when it loads.',
      props: { tab: 'html-opening' },
    },
    {
      slug: 'older-software',
      title: 'Older cloud computer software',
      description:
        'The cloud computer has older software, which cannot show the page. In place of the page, a notice says that the preview needs newer cloud computer software, and asks the member to select Restart in the workspace header. The notice has no button of its own. The header has no Reload and no Open, because no page loads. Source still shows the text of the file. When the workspace leaves Starting after the restart, the tab opens the preview again by itself. The words follow the public guide, which gives the same step.',
      props: { tab: 'html-older-software' },
    },
    {
      slug: 'failed',
      title: "The preview couldn't open",
      description:
        'The app could not open the preview of the page, because the cloud computer did not answer. In place of the page, the tab shows the failure of a Preview tab: "The preview couldn\'t open", the message of the server, and Try again, which opens the preview again. The header has no Reload and no Open, because no page loads. Source still shows the text of the file. The reply of older software keeps its own notice, because only newer software fixes it.',
      props: { tab: 'html-failed' },
    },
  ],
})
