import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../../screens/workspaceState'

export const chatWakesWaiting = defineScreen({
  title: 'Waiting for a watched turn',
  description:
    'Address autocomplete, the first session of Checkout address autocomplete, gave the debounce of the address lookups to a new session, and watched its turn. Its agent then ended its reply, so the session has no turn. A line of the app below the reply says that the session waits. It has a bell, "Waiting for a turn in", and the session chip of Debounce the address lookups to 250 ms. The chip shows the label and the state mark of its workspace. The tab of that session and the workspace show that it works. When the watched turn ends, the wake line takes the place of the line. A press on the chip shows the watched session. On a phone the chip moves under the words whole.',
  rationale:
    'Cal asked on 1 December 2026 for a small line while the agent waits for another session. The line changes into the wake line when the session wakes. He chose option B of waiting-line decision 1 on the same day. The Worker records each watch that waits in the calling session, so the line is never wrong. The line has the centred, muted style of the wake line and takes the same place, so the change at the wake is small. Its bell does not ring, and the wake line rings it, so the two read as one line that changes. The line is live state, not history. So it never folds, and a copy of the chat and the agent get no text for it.',
  relatedDocs: [
    'docs/protocol/session-watches.md',
    'docs/protocol/chat-and-events.md',
  ],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, conversation: 'wake-waiting', banner: 'none' },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'woken',
      title: 'After the wake',
      description:
        'The same chat after the watched turn finished. The wake line takes the place of the waiting line. Its bell rings, and "A turn finished in" comes before the same chip. The line starts a new turn, which reads the watched session. `app/chat/wakes` shows the same screen.',
      rationale:
        'The wake line shows at its place in the order of the events, which is the end of the chat at the time of the wake. The waiting line sits at the end of the chat too, so only the icon and the words change.',
      props: { conversation: 'wake-finished' },
    },
    {
      slug: 'two',
      title: 'Two watches',
      description:
        'The agent gave the debounce to a new session, and asked the session of Saved carts to fill a restored address. It watched both turns, then ended its reply. Each watch shows its own line, in the order in which the agent set the watches. The first line has the chip of Debounce the address lookups to 250 ms. The second line has the chip of Saved carts, with W-402, the label of the other workspace, and its state mark. The list shows Saved carts at work.',
      rationale:
        'Each waiting watch gets its own line, so each line changes into its own wake line when its turn ends. At the first wake, the other line stays at the end of the chat, below the new turn. The chip names the other workspace, so the line needs no other words for it.',
      props: { conversation: 'wake-waiting-two' },
    },
    {
      slug: 'during-turn',
      title: 'While a turn runs',
      description:
        'Cal asked for a test of an address without a postcode after the hand-off. The turn of that message runs while the watch waits. The waiting line sits below the newest item of the turn, above its working line. Each new item of the turn shows above the waiting line, so the line moves down. Stop shows in the composer.',
      rationale:
        'When the watched turn ends during a turn, the wake line joins that turn above its working line, as `app/chat/wakes/during-turn` shows. So the waiting line sits there too, and the wake line takes its place. A Stop of this turn removes the waiting line and adds no line, because the Stop drops the wake of the watch.',
      props: { conversation: 'wake-waiting-during-turn' },
    },
  ],
})
