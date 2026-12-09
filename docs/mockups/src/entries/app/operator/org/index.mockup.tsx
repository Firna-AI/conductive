import { defineScreen } from '@mokly/mokly'
import {
  hexwavePage,
  OperatorOrgScreen,
  operatorOrgSchema,
} from '../../../../screens/OperatorOrgScreen'

export const operatorOrg = defineScreen({
  title: 'Org page',
  description:
    'The page of one org for the operator: its ID, its creation day, its repositories, its provider account by its ID with Switch account, its workspaces in each state, with Removed apart from Archived, and its members with their names and roles. Hexwave runs on boat, as every org from before e2b does. A member with no name on GitHub shows the login alone. Each member opens their user page. Suspend org in the header asks first, and so does Switch account in the Provider account box. The account has its own box, so the switch, its state, and its action sit beside the account that they change. The way back leads to the Orgs tab. The page shows counts, names, IDs, dates, roles, and states only, never a chat, a file, or a secret of the org. The child pages have the question before a switch, a switch that waits, the switch build, Hexwave after the switch, the question before a suspension, the suspended org, the question before a lift, and a deleted org with its own questions.',
  relatedDocs: [],
  useCasePaths: ['user-flows/switch-org-account'],
  propSchema: operatorOrgSchema,
  props: hexwavePage,
  render: (props, context) => (
    <OperatorOrgScreen state={props} viewport={context.viewport} />
  ),
})
