import { defineScreen } from '@mokly/mokly'
import { AutomationScreen } from '../../../../screens/AutomationScreen'
import {
  ownerAutomation,
  automationStateSchema,
} from '../../../../screens/automationState'

const flow = ['user-flows/create-automation']

export const runs = defineScreen({
  title: 'Runs',
  description:
    'The newest 50 runs of the automation that reviews pull requests: queued, starting, working, needs input, done and unread, ready, stopped, and archived, then older runs. Each run shows its trigger, its pull request, its time, and its state. A run takes the state of its workspace, with the same mark as the header of that workspace. A run with a workspace opens it from its row. Older runs exist, so Show older runs ends the list. The list holds only the newest 50 runs, so each read every 10 seconds stays small. A phone shows the runs on the Runs tab.',
  relatedDocs: [],
  propSchema: automationStateSchema,
  props: { ...ownerAutomation, tab: 'runs' },
  render: (props, context) => (
    <AutomationScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'failed',
      title: 'Failed runs',
      description:
        "A failed run for each cause, among runs that did not fail. The app checks the logins of the owner before each create, so a run fails before it spends a start. That check failed two runs, so they have no workspace: the Claude login of the owner is not connected, and the GitHub access of the owner expired. Each says what failed, and the owner gets the one action that fixes it. The run of PR opened #486 failed its first start, and the run of PR pushed #486 failed its first turn. Each kept its workspace, and its row opens it, with Try again. The failed start shows the cross of its workspace. The oldest failed run used Codex, before Cal moved the automation to Claude, so its row still names Codex and offers Connect Codex. The run of PR opened #485 finished its first turn, and later its workspace could not resume, so it shows Couldn't start. An automation turns off only after three runs in a row fail, so this one stays on.",
      props: { runs: 'failed' },
    },
    {
      slug: 'skipped',
      title: 'Skipped runs',
      description:
        'Two events that started no run: a pull request that an account outside Acme opened, and a push of github-actions[bot] to the pull request of a member. Each shows its reason. An author whom the filter leaves out shows no row, because the owner chose that.',
      props: { runs: 'skipped' },
    },
    {
      slug: 'saved',
      title: 'Saved, no runs yet',
      description:
        'Morning summary after its first save: Weekdays at 09:00 in Europe/London, and no runs yet. Run now starts a run at once. It also works while the automation is off, so the owner can test it before its schedule runs. A phone shows the Automation tab.',
      props: { automation: 'morning-summary', runs: 'none', tab: 'automation' },
      useCasePaths: flow,
    },
    {
      slug: 'run-now',
      title: 'Run now',
      description:
        'Run now started the first run of Morning summary. Its workspace starts, and the row opens it.',
      props: { automation: 'morning-summary', runs: 'run-now' },
      useCasePaths: flow,
    },
  ],
})
