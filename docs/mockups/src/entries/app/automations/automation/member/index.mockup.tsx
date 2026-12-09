import { defineScreen } from '@mokly/mokly'
import { AutomationScreen } from '../../../../../screens/AutomationScreen'
import {
  ownerAutomation,
  automationStateSchema,
} from '../../../../../screens/automationState'

export const memberAutomation = defineScreen({
  title: 'Seen by a member',
  description:
    "Priya, a member who is not an admin, reads Cal's automation: its facts, its triggers, its prompt with the model, and its runs, without fields and without actions. One line says that only Cal can change it, because each run acts as Cal on GitHub and takes his agent login. Under the prompt, a read-only line says that runs can use FIGMA_TOKEN and VERCEL_TOKEN with no question, and the prompt has no Capabilities icon. The automation has pull request triggers, so the hint follows it: text in a pull request, such as a comment, can steer the agent to use these secrets.",
  relatedDocs: [],
  propSchema: automationStateSchema,
  props: { ...ownerAutomation, viewer: 'member' },
  render: (props, context) => (
    <AutomationScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'org-login',
      title: 'Runs on the org login',
      description:
        'Cal has no Claude login of his own, so the runs of his automation take the org login of Acme. Priya reads the automation. The line under the prompt says "Runs use Acme\'s Claude login and Cal\'s GitHub access." So each reader sees whose login pays for the runs.',
      props: { login: 'org' },
    },
  ],
})
