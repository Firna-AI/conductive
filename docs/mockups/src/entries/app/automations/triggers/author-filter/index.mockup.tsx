import { defineScreen } from '@mokly/mokly'
import { AutomationScreen } from '../../../../../screens/AutomationScreen'
import {
  ownerAutomation,
  automationStateSchema,
} from '../../../../../screens/automationState'

export const authorFilter = defineScreen({
  title: 'Author filter',
  description:
    'The author filter of PR opened, open under its row. Cal added dependabot[bot] to an empty Author is, so the list added Members of Acme first, and the pull requests of the members still start runs. An account outside Acme, such as a bot, starts runs only when Author is names it. The app saves each account by its GitHub ID, because a login can change owner. Author is not is empty. PR pushed keeps its filter closed, under its summary. A phone opens the filter in a sheet.',
  relatedDocs: [],
  propSchema: automationStateSchema,
  props: { ...ownerAutomation, triggers: 'author-filter' },
  render: (props, context) => (
    <AutomationScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'suggestions',
      title: 'Member suggestions',
      description:
        'Cal removed Members of Acme, so only the pull requests of dependabot[bot] start runs. The field has the focus and no text, so it offers Members of Acme first, then each member. It still takes any other GitHub login.',
      props: { triggers: 'suggestions' },
    },
    {
      slug: 'unknown-login',
      title: 'Unknown login refused',
      description:
        'Save refused the automation, because renovate-bot names no GitHub account. Its chip is marked, and the line under the list names the login and what to do. Members of Acme and dependabot[bot] stay in the list.',
      props: { triggers: 'unknown-login' },
    },
  ],
})
