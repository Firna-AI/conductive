import { defineScreen } from '@mokly/mokly'
import {
  getStartedFirstRun,
  GetStartedScreen,
  getStartedSchema,
} from '../../../../../screens/GetStartedScreen'

export const getStartedConnected = defineScreen({
  title: 'Agent connected, cloud computer ready',
  description:
    'The first build of Firna succeeded, and Claude is connected with a subscription token, so every step is done. The org step shows the cloud computer ready, and Open Firna leads to the new org.',
  relatedDocs: [],
  propSchema: getStartedSchema,
  props: {
    ...getStartedFirstRun,
    step: 'done',
    agent: 'connected',
    firstBuild: 'succeeded',
  },
  render: (props, context) => (
    <GetStartedScreen state={props} viewport={context.viewport} />
  ),
})
