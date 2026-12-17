import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const sandboxStarting = defineScreen({
  title: 'Sandbox starting',
  description:
    'Opening a stopped workspace resumes its sandbox. The chat history shows at once, with the steps of the resume at its end. The card shows no time limit: a start that passes its 20-minute limit names the limit in its error, as app/shell/error/time-limit shows. All files and Changes show the lists that the workspace saved, because a stopped sandbox does not change its files. The tools wait until the sandbox is ready. A file or a change that a member opens waits for the sandbox.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, sandbox: 'starting' },
  useCasePaths: [
    'user-flows/reopen-stopped-workspace',
    'user-flows/open-workspace-from-palette',
  ],
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'diff',
      title: 'Diff tab while starting',
      description:
        'A diff that a member opens while the sandbox is stopped resumes the sandbox, as the open of the workspace does. The diff opens in the temporary tab, which then waits for the sandbox in place of its diff. Its header keeps the name of the file and the lines that it changes, from the saved list of changes. On a phone the tab is a page of the Files tab. The diff shows when the sandbox is ready. The tab waits, because a read during the start fails and would show an error that the start ends by itself.',
      props: { focus: 'files', tab: 'diff', temporary: 'opened' },
    },
    {
      slug: 'memory',
      title: 'Resuming with its programs',
      description:
        'The last stop kept the running programs in memory. The first step says "Resuming with your files and programs as you left them", because the running programs come back too. The programs of the startup script still run, so the next step says "Keeping your startup script running", and the script does not run again. The chat history and the saved lists show at once, and the tools wait, as at each resume. A resume after a stop that ended every program keeps the step of app/shell/starting.',
      props: { lastStop: 'memory' },
      useCasePaths: ['user-flows/resume-with-programs'],
    },
  ],
})
