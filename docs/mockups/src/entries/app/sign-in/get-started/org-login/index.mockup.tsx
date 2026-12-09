import { defineScreen } from '@mokly/mokly'
import {
  getStartedFirstRun,
  GetStartedScreen,
  getStartedSchema,
} from '../../../../../screens/GetStartedScreen'

export const getStartedOrgLogin = defineScreen({
  title: 'Agent step done with the org login',
  description:
    'Priya accepted an invitation to Acme, and she has no Claude or Codex login of her own. An admin of Acme connected an org login for Claude. So the agent step is done, and its state says "Ready". Its words say that Priya can start now with Acme\'s login, and that she can connect her own at any time in her account. Under Claude, a line says "Your new sessions in Acme use Acme\'s login." The line never shows the kind, the key, or the address, because the Agents tab of the org settings shows the kind and the host to members. Claude and Codex keep Connect, and no form opens. The GitHub App step and the org step are done too, so the finish says that Acme is ready, and Open Acme leads to the workspaces of Acme. Get started shows until each step is done, so Priya sees this state only when she finishes her last step here, such as the GitHub App.',
  relatedDocs: [],
  propSchema: getStartedSchema,
  props: {
    ...getStartedFirstRun,
    step: 'done',
    agent: 'org',
    person: 'priya',
    firstBuild: 'succeeded',
  },
  render: (props, context) => (
    <GetStartedScreen state={props} viewport={context.viewport} />
  ),
})
