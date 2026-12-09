import { defineScreen } from '@mokly/mokly'
import { AutomationScreen } from '../../../../../../screens/AutomationScreen'
import {
  automationStateSchema,
  geminiAutomation,
} from '../../../../../../screens/automationState'

export const geminiMemberView = defineScreen({
  title: 'Seen by a member',
  description:
    'Priya reads the automation of Cal. The hint says "Runs can use Gemini models after Cal turns on “Let turns that no person typed use your Google sign-in”." with no link, and the failed run says "“Let turns that no person typed use your Google sign-in” is off in Cal\'s account." with no action. The line under the prompt says "Runs use Cal\'s Google sign-in and GitHub access."',
  rationale:
    'Only the owner can turn on the switch, because it belongs to the Google sign-in of the owner, from a design call of the plan on 9 December 2026. So another member reads who can fix it, as for a missing login of the owner.',
  relatedDocs: ['docs/mockups/logins.md'],
  propSchema: automationStateSchema,
  props: { ...geminiAutomation, viewer: 'member' },
  render: (props, context) => (
    <AutomationScreen state={props} viewport={context.viewport} />
  ),
})
