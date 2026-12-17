import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../screens/WorkspaceScreen'
import {
  checksWorkspace,
  workspaceStateSchema,
} from '../../../screens/workspaceState'

export const gitHubBanner = defineScreen({
  title: 'GitHub banner',
  description:
    'The branch has commits but no pull request yet: the agent was stopped before it opened one. The pull request bar shows the branch and its target, and Create PR, which asks the agent to open the pull request. On desktop, the tooltip of Create PR says “Create PR (⇧⌘P)”: each button and each link to the pull request names the key of its command, while it takes a click. The Checks tab waits for a pull request. On a phone the row opens the Checks tab, whose top names the branch and its base, calummoore/checkout-autocomplete → main, and holds the same actions under them. The actions sit there, because a button cannot sit inside the link of the row. A state shows an icon and words, never only a colour, and it tints the whole bar, never one edge. The child pages show the other states, and the actions of each state.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...checksWorkspace, conversation: 'interrupted', banner: 'none' },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
