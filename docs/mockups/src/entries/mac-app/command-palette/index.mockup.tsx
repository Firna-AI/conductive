import { defineScreen } from '@mokly/mokly'
import { MacAppScreen } from '../../../screens/MacAppScreen'
import { macAppSchema } from '../../../screens/macAppState'

export const macPalette = defineScreen({
  title: 'Command palette',
  description:
    'The command palette over a workspace in the Mac app. Each action and each setting with a shortcut ends with it, as small key chips: ⌘T for New session, ⌥⌘U for Go to Changes, and ⌘J for Go to Terminal. The Mac app gives the page every key, so a command with more than one shortcut shows its first. A command without a shortcut, and a workspace, show none. A workspace row shows no key, because Open workspace 1 to 9 follow the places in the list, and the palette orders the workspaces by their latest activity.',
  relatedDocs: [],
  propSchema: macAppSchema,
  props: {
    window: 'window',
    page: 'workspace',
    command: 'none',
    change: 'none',
    palette: 'all',
    keyChange: 'none',
    shortcutSearch: 'none',
    shortcuts: 'default',
  },
  render: (props) => <MacAppScreen state={props} />,
  variants: [
    {
      slug: 'actions',
      title: 'Actions tab',
      description:
        'The Actions tab over the workspace. The actions of the workspace show ⌘T, ⌥⌘U, ⌘J, and ⇧⌘A for Archive workspace, and New workspace shows ⌘N. Further down, the switches to Futex and Firna show ⌃2 and ⌃3, the keys of their places in the rail.',
      props: { palette: 'actions' },
    },
    {
      slug: 'settings',
      title: 'Settings tab',
      description:
        'The Settings tab in the Mac app. The Account group ends with Keyboard shortcuts, with ⌥⌘/, which opens the tab, and then This Mac, which opens the This Mac tab. Repositories shows ⌥⌘A. A browser shows no This Mac row.',
      props: { palette: 'settings' },
    },
    {
      slug: 'changed-key',
      title: 'Changed palette key',
      description:
        'The person changed the shortcut of the palette to ⇧⌘P on the Keyboard shortcuts tab. The Search row under New workspace shows ⇧⌘P in place of ⌘K, and ⇧⌘P opens the palette.',
      props: { palette: 'closed', shortcuts: 'edited' },
    },
  ],
})
