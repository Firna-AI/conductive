import { defineScreen } from '@mokly/mokly'
import { MacAppScreen } from '../../../screens/MacAppScreen'
import { macAppSchema } from '../../../screens/macAppState'

export const thisMac = defineScreen({
  title: 'This Mac',
  description:
    'The This Mac tab of the account in the Mac app, after Stats: the name of the Mac, its state, and the commands that always run on it without asking, each with Remove, and the workspaces whose commands all run without asking, each with the time left or Until you stop, and Stop. A long command shows its first three lines, and its last line fades out, with Show all under it. Show all shows the whole command, and then Show less makes it short again. After a Remove, its result shows under the list. The Mac app keeps the sidebar of the org beside the account. Always allow covers the exact text of one command, so the list shows each command as it was allowed. The tab comes last, so the tabs that a browser also shows keep their places.',
  relatedDocs: [],
  propSchema: macAppSchema,
  props: {
    window: 'window',
    page: 'this-mac',
    command: 'none',
    change: 'none',
    palette: 'closed',
    keyChange: 'none',
    shortcutSearch: 'none',
    shortcuts: 'default',
  },
  render: (props) => <MacAppScreen state={props} />,
  variants: [
    {
      slug: 'needs-input',
      title: 'A workspace needs input',
      description:
        'An agent asks to run a command on this Mac while the app shows This Mac. The workspace list marks Checkout address autocomplete with Needs input: its mark turns blue and pulses, whatever its GitHub state. Its row opens the workspace, where the request waits above the composer.',
      props: { command: 'prompt' },
    },
    {
      slug: 'removed',
      title: 'Removed',
      description:
        'The user pressed Remove beside npm run lint. The Mac removed the command and saved the change, so the command leaves the list, and the result shows under it. The result stays until the next Remove of the same command.',
      props: { change: 'removed' },
    },
    {
      slug: 'remove-not-saved',
      title: 'Removed, not saved',
      description:
        'The Mac removed npm run lint, so the command no longer runs without asking, but the Mac could not save the change. The command leaves the list, and the result names the cause that the Mac gave. Try again in the result repeats the Remove through the Mac that is connected now. The Mac takes the permission away before it saves, so a failed save never leaves it active. The result stays through each read and a reconnect, because a later read cannot show what the save lost.',
      props: { change: 'remove-not-saved' },
    },
    {
      slug: 'remove-failed',
      title: 'Not removed',
      description:
        'The Mac could not remove npm run lint. The command stays in the list with Remove, and the result names the cause that the Mac gave until the next Remove of the command, also when the Mac reconnects. The app does not try again by itself.',
      props: { change: 'remove-failed' },
    },
  ],
})
