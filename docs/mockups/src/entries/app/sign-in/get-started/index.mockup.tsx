import { defineScreen } from '@mokly/mokly'
import {
  getStartedFirstRun,
  GetStartedScreen,
  getStartedSchema,
} from '../../../../screens/GetStartedScreen'

export const getStarted = defineScreen({
  title: 'Get started',
  description:
    'The only first run, once the person has app access, in three steps: install the GitHub App on the account that owns the repositories, create an org, and connect Claude or Codex. Create org waits for the install, because a GitHub App user token reaches only what both the user and the app can reach. Create org starts the first build of the cloud computer of the org. A person with no org comes here too. The app runs every cloud computer on its own account, so the first run asks for no account and no key of a sandbox provider.',
  relatedDocs: [],
  propSchema: getStartedSchema,
  props: getStartedFirstRun,
  useCasePaths: ['user-flows/join', 'user-flows/open-sign-up'],
  render: (props, context) => (
    <GetStartedScreen state={props} viewport={context.viewport} />
  ),
})
