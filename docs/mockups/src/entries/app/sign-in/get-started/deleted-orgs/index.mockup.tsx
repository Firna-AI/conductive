import { defineScreen } from '@mokly/mokly'
import {
  getStartedFirstRun,
  GetStartedScreen,
  getStartedSchema,
} from '../../../../../screens/GetStartedScreen'

export const getStartedDeletedOrgs = defineScreen({
  title: 'Only a deleted org',
  description:
    'Cal deleted Acme Labs, his only org. A person whose orgs are all deleted counts as a person with no org, so the app opens Get started, and Create org is the next step. Before the steps, the Deleted orgs list shows Acme Labs with the day when everything is deleted and Restore. Restore opens the org again. A phone shows Get started without the rail and has no way to the Account page, so the list repeats the one of the Account page. The list shows only while the person has a deleted org, so the other pages of Get started have none.',
  relatedDocs: [],
  propSchema: getStartedSchema,
  props: {
    ...getStartedFirstRun,
    step: 'org',
    agent: 'connected',
    deletedOrgs: 'restorable',
  },
  render: (props, context) => (
    <GetStartedScreen state={props} viewport={context.viewport} />
  ),
})
