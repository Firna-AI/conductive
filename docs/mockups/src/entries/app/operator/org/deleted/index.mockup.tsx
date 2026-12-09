import { defineScreen } from '@mokly/mokly'
import {
  hexwavePage,
  OperatorOrgScreen,
  operatorOrgSchema,
} from '../../../../../screens/OperatorOrgScreen'

export const operatorOrgDeleted = defineScreen({
  title: 'Deleted org',
  description:
    'An org that an admin deleted shows the day of the delete and the day when everything is deleted. The operator can still suspend it. Its questions say what the deletion changes, and they promise its members nothing that they cannot open.',
  relatedDocs: [],
  propSchema: operatorOrgSchema,
  props: { ...hexwavePage, status: 'deleted' },
  render: (props, context) => (
    <OperatorOrgScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'suspend',
      title: 'Suspend a deleted org',
      description:
        'Suspend org asks first. Every cloud computer and build of the org stops. Each unfinished build fails, and a lift does not bring it back. No admin can restore the org while it is suspended, and everything of it is deleted on its day.',
      props: { dialog: 'suspend' },
    },
    {
      slug: 'suspended',
      title: 'Suspended deleted org',
      description:
        'The notice of the suspension names the time and the operator. The notice of the deletion keeps its day, and it says that no admin can restore the org before a lift. Lift suspension takes the place of Suspend org.',
      props: { status: 'deleted-suspended' },
    },
    {
      slug: 'lift',
      title: 'Lift a deleted org',
      description:
        'Lift suspension asks first. The org stays deleted, and an admin can restore it until everything of it is deleted. The question promises no access.',
      props: { status: 'deleted-suspended', dialog: 'lift' },
    },
  ],
})
