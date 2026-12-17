import { defineScreen } from '@mokly/mokly'
import { appDomain } from '../../../../../../../../src/shared/brand'
import {
  WaitlistScreen,
  waitlistSchema,
} from '../../../../../screens/WaitlistScreen'

export const signInWaitlistCodeFailed = defineScreen({
  title: 'Code not found',
  description:
    'Sam typed a code that does not exist. The field keeps the text with a red outline, and the reason shows under it with one thing to do: check it and try again. Nobody can guess a random code of 10 characters, so the field has no limit on attempts. A code that an operator disabled, or that is used up, names its own reason and asks for another one. The code control of mockups:serve shows each reason.',
  relatedDocs: [],
  address: appDomain,
  propSchema: waitlistSchema,
  props: {
    email: 'verified',
    code: 'unknown',
    from: 'field',
    invitations: 'none',
  },
  render: (props, context) => (
    <WaitlistScreen state={props} viewport={context.viewport} />
  ),
})
