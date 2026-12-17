import { defineScreen } from '@mokly/mokly'
import { AutomationScreen } from '../../../../../screens/AutomationScreen'
import {
  ownerAutomation,
  automationStateSchema,
} from '../../../../../screens/automationState'

export const schedules = defineScreen({
  title: 'Schedules',
  description:
    'Hourly asks for the minute of each hour. A schedule runs at most once an hour, so Hourly is the most frequent preset. The time zone of the automation shows under the triggers, and the owner can change it. Each automation has one time zone, so "Daily at 09:00" means 09:00 for its owner, and a custom cron uses it too.',
  relatedDocs: [],
  propSchema: automationStateSchema,
  props: {
    ...ownerAutomation,
    automation: 'morning-summary',
    triggers: 'hourly',
    runs: 'none',
  },
  render: (props, context) => (
    <AutomationScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'daily',
      title: 'Daily',
      description:
        'Daily asks for a time on the 24-hour clock. Weekdays asks for a time in the same way, as the saved automation of the flow shows in app/automations/runs/saved.',
      props: { triggers: 'daily' },
    },
    {
      slug: 'weekly',
      title: 'Weekly',
      description: 'Weekly asks for a day and a time.',
      props: { triggers: 'weekly' },
    },
    {
      slug: 'custom-refused',
      title: 'Custom cron refused',
      description:
        'A custom cron that runs every 15 minutes in working hours. The form refuses it and says why under the field. Save stays off until the first field names one minute, so one frequent automation cannot use up the daily starts that the orgs of one provider account share.',
      props: { triggers: 'custom-refused' },
    },
  ],
})
