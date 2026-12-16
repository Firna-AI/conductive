import { defineScreen } from '@mokly/mokly'
import { OrgSettingsScreen } from '../../../../../screens/OrgSettingsScreen'
import {
  acmeSettings,
  orgSettingsSchema,
} from '../../../../../screens/orgSettingsState'

export const repositoryOrder = defineScreen({
  title: 'Repository order',
  description:
    'Cal drags acme/marketing-site from the bottom of the list to the top. The row lifts under the pointer as a raised card, a faint copy stays in its place, and a line above acme/storefront shows where it lands. The drag looks like the drag of an org tile and of a workspace row, so every drag in the app looks the same. Escape ends the drag, and the order stays as it was. On a phone, a long press on the row lifts it, and the finger moves it in the same way. A drop saves the order at once, for the whole org, and starts no build, because the order is a setting of the app lists, not of the cloud computer.',
  relatedDocs: [],
  propSchema: orgSettingsSchema,
  props: { ...acmeSettings, tab: 'repositories', repositoryOrder: 'drag' },
  render: (props, context) => (
    <OrgSettingsScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'menu',
      title: 'Row menu',
      description:
        'Cal opens the row menu of acme/billing-service, the second row: Make default, Move up, and Move down, then Remove after a divider, in the danger colour. Make default moves the row to the top. It takes the place of Move to top, because it names the result that Cal wants. Move up and Move down move it one place. On the first row, Make default and Move up are off, and on the last row Move down is off. Remove is never off, because Edit also removes the first and the only row. It asks first, as the two Remove variants show. A phone opens the same menu as a sheet with the name of the repository. Alt and Up or Down, with no other modifier, also move a focused row one place, and the focus stays on it.',
      props: { repositoryOrder: 'menu' },
    },
    {
      slug: 'moved',
      title: 'After Make default',
      description:
        'Cal selected Make default on acme/billing-service. The list now starts with acme/billing-service, which shows Default, then acme/storefront and acme/marketing-site. A screen reader hears "acme/billing-service moves to place 1 of 3". New workspace now picks acme/billing-service and lists the repositories in this order, and so does a new automation. New workspace keeps its rule of the first ready repository, now in this order. A draft that already picked a repository keeps it. Every member sees the new order at the next read of the list.',
      props: { repositoryOrder: 'moved' },
    },
    {
      slug: 'remove-default',
      title: 'Remove the default',
      description:
        'Cal selected Remove in the row menu of acme/storefront, the first row. The question "Remove acme/storefront?" says that New workspace no longer offers it and that acme/billing-service becomes the default. Its 2 automations that are on turn off, and only their owners can turn them on again. The question names these losses before anything saves, because an add of the repository again puts it at the end of the order, and the automations stay off. Cancel changes nothing. Remove shows a spinner until the server answers. Then the row leaves the list, the focus goes to the next row, and a screen reader hears "acme/storefront is removed". The repository notice then names acme/storefront with Build computer, because a removal starts no build. The question has no warning about the install script, because the log of a failed build shows the cause. A failed removal keeps the question and the row, and a toast says "The repository wasn\'t removed." with the error. A phone opens the question as a sheet.',
      props: { repositoryOrder: 'remove-first' },
    },
    {
      slug: 'remove-last',
      title: 'Remove another row',
      description:
        'Cal selected Remove in the row menu of acme/marketing-site, the last row. It is not the default, and both of its automations are off already, so the question "Remove acme/marketing-site?" says only that New workspace no longer offers it. On the only row, the question says instead that no new workspace can start until Cal adds a repository.',
      props: { repositoryOrder: 'remove-last' },
    },
  ],
})
