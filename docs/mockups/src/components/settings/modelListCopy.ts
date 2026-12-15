import { productName } from '../../../../../src/shared/brand'
import type { LoginOwner } from '../../../../../src/ui/components/settings/EndpointModels'

/** The pickers that offer the models of a list, for each owner of a login. */
const pickers: Readonly<Record<LoginOwner, string>> = {
  personal: 'Your model pickers',
  org: 'The model pickers on this login',
}

/**
 * The words of the model list of an own endpoint login: the field of its
 * form, and the line under a connected login. It imports no fixture, so the
 * app can take the words from here too.
 */
export const modelListCopy = {
  label: 'Models',
  placeholder: 'Search or type a model ID',
  /** The spoken name of the text field after the chips. */
  addLabel: 'Add a model',
  /** The name of the menu of suggestions under the field. */
  suggestions: 'Models of the endpoint',
  /** The hint under the field: what the list does, and what none does. */
  hint: (owner: LoginOwner) =>
    `${pickers[owner]} offer these models. With none, they offer each model that the endpoint lists.`,
  /** The row that adds a typed model ID that the endpoint list lacks. */
  add: (id: string) => `Add ${id}`,
  notListed:
    "The endpoint doesn't list this model. Add it if the endpoint serves it.",
  /** The warning under the field after a read of the list that failed. */
  readFailed: `${productName} couldn't read the model list of this endpoint. Type the ID of each model, or check the address and the key.`,
  /** The words before the saved models, under a connected login. */
  saved: (owner: LoginOwner) => `${pickers[owner]} offer`,
} as const
