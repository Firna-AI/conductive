import { defineScreen } from '@mokly/mokly'
import { AutomationScreen } from '../../../../../screens/AutomationScreen'
import {
  ownerAutomation,
  automationStateSchema,
} from '../../../../../screens/automationState'

export const automationCapabilities = defineScreen({
  title: 'Capabilities',
  description:
    'Cal pressed the Capabilities icon of his automation that reviews pull requests. The icon sits in the bar of the prompt box, before the model picker, and the control opens above it. Its line says "What agents in each run can use." Automations keep Mac access off, so the control has no Mac access part. Its only part is Secrets: each secret of Acme with a checkbox and an info icon, which shows its description. FIGMA_TOKEN and VERCEL_TOKEN are checked, so each run workspace starts with them pre-approved, and a run that needs one does not wait for a member. SENTRY_AUTH_TOKEN is for all agents, so it stays checked and off, with the words "All agents". Manage secrets opens the Secrets tab of the org settings. Under the prompt box, a line says that runs can use FIGMA_TOKEN and VERCEL_TOKEN with no question. The automation has pull request triggers, so a hint follows it: text in a pull request, such as a comment, can steer the agent to use these secrets. A check changes the form, so Save turns on, and Save keeps the secrets with the rest of the automation. On a phone, the icon stays in the bar, and a press opens the control as a sheet.',
  relatedDocs: [],
  propSchema: automationStateSchema,
  props: { ...ownerAutomation, capabilities: 'open' },
  render: (props, context) => (
    <AutomationScreen state={props} viewport={context.viewport} />
  ),
})
