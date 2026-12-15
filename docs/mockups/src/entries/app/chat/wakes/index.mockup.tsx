import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const chatWakes = defineScreen({
  title: 'Woken by a watched turn',
  description:
    'Address autocomplete, the first session of Checkout address autocomplete, gave the debounce of the address lookups to a new session with a workspace tool, and watched the turn of that session. Its agent then ended its reply, so the session waited with no turn, under the waiting line of that watch. The watched turn finished, so a line of the app wakes the session in the place of the waiting line: a bell, "A turn finished in", and the session chip of Debounce the address lookups to 250 ms, with the label and the state mark of its workspace. The line starts a new turn, which acts for Cal, who set the watch. The new turn reads the watched session. The line is not a message of a member, so it has no bubble, and it stays in view when the work of its turn folds. A press on the chip shows the watched session. On a phone the chip moves under the words whole. The child pages show the waiting line before the wake, a failed turn, a stopped turn, a session of another workspace, and a wake during a turn.',
  rationale:
    'Cal chose option C of watch decision 1 on 20 November 2026: a watch call wakes the calling session when the watched turn finishes, fails, or stops. Watch decision 6 B adds the end reason of that turn, in the words of the app, when its end names one. The line of a late secret answer is the precedent for a line of the app that starts a turn (secrets decision 10 B). The words come before the chip, as "Stopped from" comes before the chip of a stop from a session (decision 279), because the title of a session often reads as a command. The end comes first, so it stays on the first line when the chip wraps, and a screen reader hears it before the chip. The chip names the workspace, so the line names no workspace in words. One bell marks each end, because the icon of a stop or of an error would read as an end of a turn of this session. The agent of the woken session and the copy of a transcript get the same words, with the session link in place of the chip.',
  relatedDocs: [
    'docs/protocol/session-calls.md',
    'docs/protocol/secret-late-answers.md',
  ],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, conversation: 'wake-finished', banner: 'none' },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
