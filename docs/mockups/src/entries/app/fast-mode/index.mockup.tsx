import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../screens/workspaceState'

export const fastMode = defineScreen({
  title: 'Fast mode',
  description:
    'The model menu of Checkout address autocomplete with Fast on. The favourites come first, and none is marked, because none is Opus 5.5 High with Fast on. The Fast row comes after the Effort row. Its end holds ⇧⌘E, the key of Fast mode, then the switch, and the row has no other text. The trigger reads "Opus 5.5 High Fast". Fast is part of the choice of a message, so the session, the saved default, and a new workspace carry it. A click or Space changes the switch, and the menu stays open. ⇧⌘E turns fast mode on or off without the menu. A phone shows no key. The key runs only where a session tab shows, so the menus of New workspace and Preferences show no key.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, composer: 'picker', modelChoice: 'fast' },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'off',
      title: 'Fast off',
      description:
        'The same menu with Fast off, and the same key. The trigger reads "Opus 5.5 High", and the menu marks the favourite Opus 5.5 High. Fast starts off, and it stays as a member sets it, as the effort does.',
      props: { modelChoice: 'workspace' },
    },
    {
      slug: 'trigger',
      title: 'Fast on',
      description:
        'The menu is closed, and Fast is on. The trigger reads "Opus 5.5 High Fast", with Fast in the muted colour of the effort. When the bar of a phone is full, Fast gives way with the effort. The trigger shows the speed, so each member sees before the send that the message runs fast.',
      props: { composer: 'draft' },
    },
    {
      slug: 'no-fast',
      title: 'A model without fast mode',
      description:
        'Sonnet 5.5 offers no fast mode, so its menu ends with the Effort row and has no Fast row. No favourite is marked, because none is Sonnet 5.5 High. A change to such a model turns fast off, and ⇧⌘E does nothing for it. A change back to a model with fast mode keeps fast off.',
      props: { modelChoice: 'no-fast' },
    },
  ],
})
