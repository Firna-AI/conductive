import { defineScreen } from '@mokly/mokly'
import {
  getStartedFirstRun,
  GetStartedScreen,
  getStartedSchema,
} from '../../../../../screens/GetStartedScreen'

export const getStartedOrgCreated = defineScreen({
  title: 'Org created',
  description:
    'Firna exists, and the rail shows it. Create org started the first build of its cloud computer, and the org step shows that the cloud computer is being prepared, with the time of the build. The build shows inside the org step, so Get started keeps its three steps, and the person connects an agent while it runs. The form of Claude is open, because the default model is a Claude model. It offers a subscription token, an API key, or an own endpoint, as the account does, and on a phone the three kinds wrap onto two lines. Codex can follow at any time.',
  relatedDocs: [],
  propSchema: getStartedSchema,
  props: { ...getStartedFirstRun, step: 'done', firstBuild: 'running' },
  useCasePaths: ['user-flows/join'],
  render: (props, context) => (
    <GetStartedScreen state={props} viewport={context.viewport} />
  ),
})
