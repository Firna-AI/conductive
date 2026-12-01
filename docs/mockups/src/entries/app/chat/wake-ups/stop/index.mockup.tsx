import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../../screens/workspaceState'

export const stopWakeUps = defineScreen({
  title: 'A Stop cancels the wake-ups of its turn',
  description:
    'Cal asked the agent of Address autocomplete to run the end-to-end suite against the staging address provider. The provider limited the requests, so the agent set two wake-ups to run the suite again, at 00:30 and at 06:00 UTC. Then it went on to record the answers of the provider into the test fixtures, and Cal pressed Stop. The Stop cancelled the two wake-ups that this turn set. Their cards left the footer, and the stop line names them after a dot: "You stopped the agent · 2 wake-ups cancelled". An earlier turn set the wake-up of the checks, so its card stays above the composer, with its Cancel.',
  rationale:
    'Cal chose B of wake-up decision 6 on 1 December 2026: a Stop cancels only the pending wake-ups that the stopped turn set, and the stop line names them. Earlier wake-ups stay, each with its own Cancel, because a member presses Stop to halt the turn in front of them. The note gives a count, as the decision gives it, because the work of the stopped turn holds each call that set a wake-up. It is the first note, because it names what the Stop itself ended. Stop still asks no question first. A Close of the tab of a running session stops its turn in the same way, and the line shows when the session opens again.',
  relatedDocs: [
    'docs/protocol/wake-ups-delivery.md',
    'docs/protocol/stop-and-resume.md',
  ],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, conversation: 'wake-up-stop', banner: 'none' },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'one',
      title: 'A chain of wake-ups',
      description:
        'The wake-up of the checks started a turn at 09:00. Two checks still ran, so the agent set the next wake-up, to read them again at 09:30, and went on to read the log of the slowest job. Cal pressed Stop to end the chain: "You stopped the agent · 1 wake-up cancelled". No card stays, so no later turn starts.',
      rationale:
        'A member stops a loop with Stop, as the session calls require, and a chain of wake-ups is such a loop. So a Stop that cancels no wake-up was left out of wake-up decision 6.',
      props: { conversation: 'wake-up-stop-one' },
    },
    {
      slug: 'several',
      title: 'Each wake-up of the session',
      description:
        'Cal asked the agent to keep an eye on the checks of #482 until the next morning. The agent set three wake-ups, today at 18:30 and at 21:00, and tomorrow at 09:00. Then it ran the failed jobs again, which Cal did not ask for, and Cal pressed Stop: "You stopped the agent · 3 wake-ups cancelled". This turn set each pending wake-up of the session, so no card stays above the composer.',
      props: { conversation: 'wake-up-stop-several' },
    },
    {
      slug: 'from-session',
      title: 'A stop from a session',
      description:
        'The agent of the second session, Debounce the address lookups to 250 ms, stopped the turn of the staging run with a workspace tool, because its own turn changes the same test fixtures. No member pressed Stop, so the line names that session: "Stopped from", its session chip, then "· 2 wake-ups cancelled". The card of the earlier wake-up stays. The second session still works, so the workspace and the mark of the chip show that it works. On a phone the line wraps, and the chip moves to the next line whole.',
      rationale:
        'A stop through the workspace tools is an explicit Stop, so it cancels the wake-ups of the stopped turn too. Decision 279 gives its line "Stopped from" and the chip, and the note follows the chip, as each note of a stop does.',
      props: { conversation: 'wake-up-stop-from' },
    },
    {
      slug: 'left-org',
      title: 'A member who left the org',
      description:
        'Jonas pressed Stop on the turn of the staging run, and then left Acme. Cal reads a line that names no member: "The agent stopped · 2 wake-ups cancelled". The card of the earlier wake-up stays.',
      rationale:
        'A stop line names no member who left the org, so the note follows the words of a stop that names nobody.',
      props: { conversation: 'wake-up-stop-left' },
    },
  ],
})
