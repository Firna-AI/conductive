import { defineScreen } from '@mokly/mokly'
import { AutomationScreen } from '../../../../../../screens/AutomationScreen'
import {
  ownerAutomation,
  automationStateSchema,
} from '../../../../../../screens/automationState'

export const suspendedAutomation = defineScreen({
  title: 'Automation of a suspended org',
  description:
    "Cal's automation that reviews pull requests, after the operator suspended Acme. The notice of the org is at the top. The facts, the triggers, and the prompt show without fields, with the line of the secrets that the runs use, and the page has no Save, Run now, Delete, Turn off, or Add trigger. The notice says why, so the page does not say that only the owner can change it. No line names the logins of runs, and no hint warns about pull requests, because a suspended org starts no run. The runs show the stop of the suspension, and the run that waited in the queue shows as skipped, because Acme is suspended. A phone shows the Automation and Runs tabs, each under the notice.",
  relatedDocs: [],
  propSchema: automationStateSchema,
  props: { ...ownerAutomation, org: 'suspended', runs: 'suspended' },
  render: (props, context) => (
    <AutomationScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'runs',
      title: 'Runs on a phone',
      description:
        'The Runs tab of the same automation on a phone. The notice of the org stays at the top, above the runs, so a member who reads the runs still sees the suspension and the abuse address. A desktop shows the runs in their column, beside the form under the notice.',
      props: { tab: 'runs' },
    },
    {
      slug: 'unavailable',
      title: 'Not available',
      description:
        'The page of an automation that Acme no longer has, after the operator suspended Acme. The notice of the org is at the top, above the words that this automation is not available. Open Automations opens the automations of the suspended org.',
      props: { read: 'unavailable' },
    },
    {
      slug: 'not-loaded',
      title: 'Not loaded',
      description:
        'The page after the read of the automation failed, in the suspended org. The notice of the org is at the top, above the load failure and Try again.',
      props: { read: 'failed' },
    },
  ],
})
