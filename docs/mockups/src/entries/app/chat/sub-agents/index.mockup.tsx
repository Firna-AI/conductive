import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const chatSubAgents = defineScreen({
  title: 'Sub-agents at work',
  description:
    'The agent ended its reply, and its background work still runs, so the turn shows Working with its time. A sub-agent moves the address book: its run of tool calls is folded, so the line of the run shows a spinner. The newest run is open. Its Agent call says "Using Agent" with the task of the sub-agent and a spinner, and the muted line under it gives the current step, the count of steps, and a clock that moves. The watch of the checks of pull request #482 runs in the background, so its line says "Running" with a spinner until the checks end.',
  rationale:
    'Cal chose B of decisions 1, 2, 3, and 5 of the sub-agent progress plan on 8 December 2026, after a member saw only "Working 27m 28s". A progress field on the Agent line, drawn by the app, shows what a sub-agent does. A background command stays running until it ends. A folded run with a running call shows a spinner. This changes background work decision 3, which showed the background call as done at once. Text in the detail of the line, a live line that is not history, and the nested calls of the sub-agent were rejected.',
  relatedDocs: [
    'docs/protocol/subagents-and-background-commands.md',
    'docs/protocol/chat-and-events.md',
    'docs/protocol/background-work.md',
  ],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    conversation: 'sub-agents-running',
    banner: 'checks-running',
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'done',
      title: 'Sub-agents done',
      description:
        'Both sub-agents ended, and the agent said so. Each Agent call says "Used Agent", and its line keeps the count of steps and the duration. The folded run has no spinner now. The watch of the checks still runs, so the turn still shows Working.',
      rationale:
        'A finished line still says what happened, so it keeps the steps and the duration. It drops the last step, because the sub-agent no longer does it.',
      props: { conversation: 'sub-agents-done' },
    },
    {
      slug: 'failed',
      title: 'Sub-agent failed',
      description:
        'The sub-agent of the review ended with an error. Its call says "Used Agent" and ends with Failed, and its line keeps the steps and the duration. The sub-agent of the address book still works, so its folded run keeps its spinner.',
      props: { conversation: 'sub-agents-failed' },
    },
    {
      slug: 'stopped',
      title: 'Stopped during the wait',
      description:
        'Cal pressed Stop while the sub-agents and the watch of the checks ran. The work before the reply folds, and the user opened the fold. Each Agent call ends with Stopped and keeps its steps and its duration. The watch of the checks ends with Stopped too.',
      props: { conversation: 'sub-agents-stopped', fold: 'open' },
    },
  ],
})
