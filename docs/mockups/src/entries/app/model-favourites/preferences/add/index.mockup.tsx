import { defineScreen } from '@mokly/mokly'
import { AccountScreen } from '../../../../../screens/AccountScreen'
import {
  accountGeneral,
  accountSchema,
} from '../../../../../screens/accountState'

export const modelFavouritesAdd = defineScreen({
  title: 'Add a favourite',
  description:
    'Cal keeps four favourites, so Add a favourite is on. A press opens the list of every model, in the two groups of All models: the Claude models, then the Codex models, with no brand names. The list marks no model, and it has no efforts and no Fast switch. On a computer it opens below the button. A phone opens it in a sheet, as Add trigger of an automation does, because the list is a menu of the section, not a model picker. The pointer is on Opus 5.5. A pick adds the model at the end of the list, at the effort of the default of new workspaces, here High, or at the nearest lower effort of the model, or at its lowest effort, with Fast off. When that choice is already a favourite, the pick takes the nearest effort of the model that no favourite holds, lower efforts first. So a pick never adds an exact copy, which the save would drop with no word. The list then saves at once, as each change of the section does.',
  relatedDocs: [],
  propSchema: accountSchema,
  props: { ...accountGeneral, tab: 'preferences', favourites: 'add-open' },
  render: (props, context) => (
    <AccountScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'added',
      title: 'After a pick',
      description:
        'Cal picked Opus 5.5. The default of new workspaces is Opus 5.5 High, which the list already holds, so the new favourite takes Medium: the nearest effort of Opus 5.5 that no favourite holds, lower efforts first. Opus 5.5 Medium joins the end of the list, with Fast off, and the list saves at once. A new favourite goes to the end, so the order that the member set stays. The list now holds five, so Add a favourite is off, and the line under the list says that the menu shows five favourites at most. A pick of a model that no favourite holds at High, such as GPT-6 Astra, adds it at High. The keyboard focus moves to the picker of the new row, which changes its effort and Fast. The focus moves there, because the fifth favourite turns Add a favourite off, and the member often changes the effort next.',
      props: { favourites: 'added' },
    },
    {
      slug: 'no-free-effort',
      title: 'No free effort',
      description:
        'Cal keeps Opus 5.5 High, then Fable 5.1 at each of its three efforts: Low, Medium, and High. Fable 5.1 has no fast mode. Cal picked Fable 5.1 in the list of Add a favourite. No effort of Fable 5.1 is free, so the pick adds nothing, and the list does not save. The line under the list says "Fable 5.1 is already a favourite at every effort." It stays until the next pick or change. Nothing failed, so the line is muted, not in the rose colour of an error. A screen reader reads it out when it shows. Add a favourite stays on, because the list holds four.',
      props: { favourites: 'no-free-effort' },
    },
  ],
})
