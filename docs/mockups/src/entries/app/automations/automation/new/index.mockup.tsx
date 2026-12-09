import { defineScreen } from '@mokly/mokly'
import { AutomationScreen } from '../../../../../screens/AutomationScreen'
import {
  ownerAutomation,
  automationStateSchema,
} from '../../../../../screens/automationState'

export const newAutomation = defineScreen({
  title: 'New automation',
  description:
    'New automation opens an empty automation. Its name says Untitled automation, it is active, and it uses the first repository and the General section. It has no trigger yet, and the prompt asks what the automation should do. An automation can have no trigger, because Run now still starts it. Save is the only action, and it stays off until the prompt has text, because a run without a prompt has no task. The Runs list says No runs yet, and a phone shows no tabs until the first save.',
  relatedDocs: [],
  propSchema: automationStateSchema,
  props: { ...ownerAutomation, automation: 'new', runs: 'none' },
  useCasePaths: ['user-flows/create-automation'],
  render: (props, context) => (
    <AutomationScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'org-login',
      title: 'Runs on the org login',
      description:
        'Priya, a member of Acme, opens New automation, so the new automation is hers. She has no Claude login of her own, and Acme has an org login for Claude. The line under the prompt says "Runs use Acme\'s Claude login and your GitHub access." The org login pays for runs that no person watches, so the line names it before the first save. The form has no notice that asks to connect Claude, and no other change. Save stays off until the prompt has text, as for any new automation.',
      props: { viewer: 'member', login: 'org' },
    },
    {
      slug: 'org-models',
      title: 'Models of the org endpoint',
      description:
        'The same new automation of Priya, with the model picker open. The Claude login of Acme runs on its gateway, whose model list does not name Fable 5.1. So the menu lists four of her five favourites, without Fable 5.1 Low, and All models leaves out Fable 5.1, as the composer on that login does. The picker follows that list, so a run does not fail on a model that the list leaves out. Effort and the Fast switch follow. An automation has no session yet, so no favourite shows the external link icon.',
      props: { viewer: 'member', login: 'org', modelMenu: 'open' },
    },
  ],
})
