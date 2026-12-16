import { defineScreen } from '@mokly/mokly'
import {
  OperatorUserScreen,
  operatorUserSchema,
} from '../../../../../../screens/OperatorUserScreen'

export const operatorUserAccessOrgInvitation = defineScreen({
  title: 'Org invitation',
  description:
    '@kt-null came in when they accepted an invitation to Hexwave from @vex-ops, the admin of Hexwave. The org name opens its org page, and the login of the admin opens the page of that user. Org invitations let in any number of people, so the page traces each invited person to one org and one admin, and the operator can suspend both. The record keeps the admin, because an accepted invitation does not stay.',
  relatedDocs: [],
  propSchema: operatorUserSchema,
  props: { page: 'orgInvitation', dialog: 'none' },
  render: (props, context) => (
    <OperatorUserScreen state={props} viewport={context.viewport} />
  ),
})
