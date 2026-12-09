import { defineScreen } from '@mokly/mokly'
import { appDomain } from '../../../../../../src/shared/brand'
import { SignInScreen } from '../../../screens/SignInScreen'

export const signIn = defineScreen({
  title: 'Sign in',
  description:
    'The GitHub sign-in of the app, at the app subdomain. Continue with GitHub signs in a user. The GitHub App also signs the user in, so one GitHub step gives both the identity and the repository access. Outside open sign-up, a new person gets an account without app access, and the waitlist opens. During open sign-up, the new account gets app access at once, and Get started opens. Sign up and Sign in of the site lead here. The page stands alone, without the rail, because nobody is signed in yet.',
  relatedDocs: [],
  address: appDomain,
  props: {},
  useCasePaths: ['user-flows/sign-up', 'user-flows/open-sign-up'],
  render: (_props, context) => <SignInScreen viewport={context.viewport} />,
})
