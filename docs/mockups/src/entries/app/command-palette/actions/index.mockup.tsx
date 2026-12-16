import { defineScreen } from '@mokly/mokly'
import {
  CommandPaletteScreen,
  commandPaletteSchema,
} from '../../../../screens/CommandPaletteScreen'

export const paletteActions = defineScreen({
  title: 'Actions tab',
  description:
    'Over the list, the actions of Acme come first: New workspace, with ⌥⌘N, and New section. Create org and a switch to each other org follow, with ⌃2 and ⌃3. A switch to an org opens its list. The Window group holds Hide the sidebar, with ⌘B. The Help group ends the tab with Send feedback, with ⌥⌘F, which opens the Feedback dialog over the page. The palette offers only the actions that the page offers. Resume, the owner picker, Sign out, and the pull request actions other than the merge queue stay on their pages. Send feedback is an exception, because no other control opens its dialog.',
  relatedDocs: [],
  propSchema: commandPaletteSchema,
  props: { over: 'list', view: 'actions' },
  render: (props, context) => (
    <CommandPaletteScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'workspace',
      title: 'In a workspace',
      description:
        'Over an open workspace, its actions come first: New session, Session history, a Go to row for each tab of the right column, New terminal, Merge latest main, and Archive workspace. New session shows ⌥⌘T, Go to Changes ⌥⌘U, Go to Terminal ⌘J, and Archive workspace ⇧⌘A. New terminal shows while the Terminal tool offers its +, so not at the limit of 10 terminals. Merge latest main sends a fixed prompt to the agent, which merges the latest `main` into the branch. It names the target branch of the workspace. Merge latest main shows only in the palette, and its command has no default key. Only the owner of the workspace and the admins of the org see Archive. The Help group still ends the tab. A phone opens the palette from the list, so its page shows the actions of the list.',
      props: { over: 'workspace' },
    },
    {
      slug: 'archived',
      title: 'In an archived workspace',
      description:
        'Priya, a member who is not an admin, opens the palette over Checkout address autocomplete, which Cal archived. The actions of the workspace are Session history and Restore workspace. Neither row shows a shortcut, because neither command has a default one. An archived workspace has no new session and no right column to go to, and Archive workspace is gone. Every member can restore a workspace, also one of another member, while the app keeps its cloud computer and the org is not suspended. A phone opens the palette from the list, so its page shows the actions of the list.',
      props: { over: 'archived' },
    },
  ],
})
