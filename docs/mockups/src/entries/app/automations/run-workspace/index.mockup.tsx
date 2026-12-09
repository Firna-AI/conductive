import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const runWorkspace = defineScreen({
  title: 'Run workspace',
  description:
    "The workspace of the run of PR opened #482, in General. Its header links to the automation Review pull requests and to the pull request on GitHub. Its base branch is the head branch of #482, so the bar shows calummoore/review-address-autocomplete-3f8m → calummoore/checkout-autocomplete. The run starts its own branch from the head commit of #482, so the bar does not show #482. Changes compare with the base branch, so the run shows only its own work. The branch took the title of the run before the sandbox created it, and Changes stays empty until the run edits files. Its first message is the prompt, a separator line, and the facts of the trigger: the automation, the trigger, the number and the address of the pull request, its head branch with the head commit, the branch that it merges into, and the branch that the run's work goes to. It copies no title or body of the pull request, because the agent reads the pull request itself. The agent works on it.",
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    run: 'pull-request',
    conversation: 'first-turn',
    banner: 'no-commits',
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'starting',
      title: 'Starting',
      description:
        'The cloud computer of the run starts. The first message waits, and the steps fetch the pull request before they create the branch. The bar already names the base branch, the head branch of #482.',
      props: { sandbox: 'starting', conversation: 'queued' },
    },
    {
      slug: 'run-now',
      title: 'Run of Run now',
      description:
        'The workspace of the run that Run now started, on a new branch from main. Its base branch is the default branch, main, as for a workspace that a person created. Its header links to Morning summary only, and its first message names the automation and the trigger, Run now.',
      props: { run: 'run-now', banner: 'no-commits' },
      useCasePaths: ['user-flows/create-automation'],
    },
    {
      slug: 'start-failed',
      title: 'First start failed',
      description:
        'The workspace of the run of PR opened #486, whose first start failed. The line under the header still links to the automation and to #486. The bar shows the message that the app saved for the start, and Try again starts a new sandbox in the same workspace. The first message of the run waits in the queue, and the composer under the bar takes more messages. The files and the tools show the error. The row of the run in the Runs list opens this workspace. The run stays failed after Try again, and the failed start counts toward the turn-off after three failed runs in a row.',
      props: { run: 'start-failed', sandbox: 'error', conversation: 'queued' },
    },
    {
      slug: 'turn-failed',
      title: 'First turn failed',
      description:
        'The workspace of the run of PR pushed #486, whose first turn stopped with an error of the model provider. The error names the cause, and Try again retries the turn. A failed turn counts as output, so the workspace shows Ready. The Runs list shows the run as failed with the same words, because Ready would hide the failure. Its row opens this workspace.',
      props: { run: 'turn-failed', conversation: 'failed' },
    },
  ],
})
