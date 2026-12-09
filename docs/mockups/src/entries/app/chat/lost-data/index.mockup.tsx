import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const lostData = defineScreen({
  title: 'Output left out',
  description:
    'A second turn ran the whole test suite, which printed more output than the runner keeps. The folded work of the turn says "1.2 MB of output left out", so the turn shows that it lacks output before anyone opens it. The runner writes no notice into the output, so the count is the only sign. The count names no limit, because the user cannot change it.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    conversation: 'output-left-out',
    banner: 'checks-running',
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'running',
      title: 'Output left out of one call',
      description:
        'While the turn runs, its tool calls show one by one. The test run gives its result and "1.2 MB left out" on its own line, and the open group keeps the total in its first line.',
      props: { conversation: 'output-left-out-running' },
    },
    {
      slug: 'files',
      title: 'Files left out',
      description:
        'A codemod changed 247 files. The runner keeps 200 of them. The turn shows the first 8 files and "Show 192 more", or 5 files and "Show 195 more" on a phone, so a long list does not push the reply out of view. That button shows all 200 files, then "47 more files" as plain text, because the chat has no action that opens Changes yet.',
      props: { conversation: 'files-left-out', banner: 'none' },
    },
    {
      slug: 'refused',
      title: 'Lost runner events',
      description:
        'The workspace refused three events, one for each reason: an update of a tool call that was too large and part of a reply that it could not read, both of this turn, and a tool update of a turn that never started. Each one shows as one line at its place, which names what was lost and why. It never shows the lost data. The first line is among the work before the last message of the agent, so it folds with that work, and the line of the fold shows no mark for it. The stopped turn changed more files than the runner lists, so its line ends with "5 changed files not listed", because a stopped turn shows no file list. The line of the turn that never started belongs to no turn, so it stays in view.',
      props: { conversation: 'lost-lines', banner: 'none' },
    },
    {
      slug: 'turn-end',
      title: 'Lost end of a turn',
      description:
        'The event that ends the turn could not be read. The turn still ends, so its work folds and the composer is ready, but its time and files are missing, and one line says so. A failed turn whose error is lost shows "The error of a turn was lost because it could not be read" in place of the error and Try again.',
      props: { conversation: 'lost-turn-end', banner: 'checks-running' },
    },
  ],
})
