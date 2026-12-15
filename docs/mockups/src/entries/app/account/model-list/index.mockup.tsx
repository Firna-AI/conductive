import { defineScreen } from '@mokly/mokly'
import { productName } from '../../../../../../../src/shared/brand'
import {
  endpointLists,
  savedClaudeList,
  typedModel,
} from '../../../../fixtures/modelLists'
import { AccountScreen } from '../../../../screens/AccountScreen'
import { accountAgents, accountSchema } from '../../../../screens/accountState'

/** Model IDs in a sentence, such as "A, B, and C". */
const listed = (ids: readonly string[]) =>
  new Intl.ListFormat('en', { type: 'conjunction' }).format(ids)

export const accountModelList = defineScreen({
  title: 'Models of an own endpoint login',
  description: `Cal opened the form of Claude on its own endpoint kind, typed the address of his proxy, and pasted the key. The Models field under the API key field holds two chips, claude-opus-5-5 and claude-haiku-5-5, and its text field has the focus. The menu under it suggests the model list of the proxy, each model by its model ID: ${listed(endpointLists.claude)}. A model that the operator lists also shows its label, such as Opus 5.5. The chosen models have a check. Words in the text field search the list. The hint says "Your model pickers offer these models. With none, they offer each model that the endpoint lists." Codex already runs on Cal's proxy with no model list, so its pickers offer each model that the proxy lists.`,
  rationale:
    'The design call "The model list of a login" of the OpenCode plan, from 15 December 2026, after the user chose OpenCode decision 4 F and asked that the setup of an endpoint can give its models. The form of each own endpoint login, personal or org, of each agent has the field. When the field holds models, the pickers on the login offer exactly those models, as app/chat/endpoint-models/saved-list shows, and the endpoint list only suggests models. When the field is empty, the pickers offer each model that the endpoint lists, as app/chat/endpoint-models shows. So a list of hundreds of models stays short in the pickers. A model that the operator also lists keeps its label and its efforts, so the menu shows the label after the ID. Each other model runs at its default effort. The form reads the model list once the address and the key are in their fields, so that it can suggest models before Connect, as the mockups propose. The field is not a secret, unlike the key and the address. The OpenCode form needs the login card of OpenCode decisions 2 and 3, so the mockups draw the field on the forms of Claude and Codex.',
  relatedDocs: [],
  propSchema: accountSchema,
  props: { ...accountAgents, form: 'claude', ownEndpoint: 'model-list' },
  render: (props, context) => (
    <AccountScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'typed',
      title: 'Typed model ID',
      description: `Cal typed ${typedModel}, a model that the list of the proxy does not name. No model of the list holds the words, so the menu offers one row, "Add ${typedModel}", with the note "The endpoint doesn't list this model. Add it if the endpoint serves it." Enter, or a press on the row, adds the chip.`,
      rationale:
        'The design call "The model list of a login": the field accepts a model ID that the owner types, for a model that the endpoint list does not name, such as a model that a host serves and does not list. The app cannot check such an ID before a turn. A typed model ID that the endpoint does not serve fails in its turn, with the cause that names the model ID, as app/chat/endpoint-models/typed shows (own endpoint decision 5). So the note asks for a model that the endpoint serves, before the save.',
      props: { ownEndpoint: 'model-list-typed' },
    },
    {
      slug: 'read-failed',
      title: 'Model list not read',
      description: `The proxy refused the key when the form read its model list, so the field suggests no models. A warning takes the place of the hint: "${productName} couldn't read the model list of this endpoint. Type the ID of each model, or check the address and the key." Cal typed claude-opus-5-5 and claude-haiku-5-5, which show as chips. Connect saves the login with these models.`,
      rationale:
        'The design call "The model list of a login": an endpoint without a readable model list, which before got only a warning after the save, then still works, because the pickers offer the typed models. The warning starts with the words of the warning of a failed read on the Agents tab, as app/account/endpoint-models/read-failed shows, and it adds what the field can still do. The same warning covers an address that serves no list and a key that the endpoint refused, because the read cannot tell them apart. It has an icon and words, so it never depends on colour alone.',
      props: { ownEndpoint: 'model-list-read-failed' },
    },
    {
      slug: 'saved',
      title: 'Saved model list',
      description: `Cal pressed Connect with three models in the field. Claude runs on Cal's proxy, and under "Own endpoint at proxy.example.com" the Claude row says "Your model pickers offer ${listed(savedClaudeList)}." Each model ID shows as code. The pickers of Cal on the login offer these three models: Opus 5.5 with its label and its efforts, and the two others by their model IDs, at Default, their one effort. The Codex row has no model list, so it has no such line. The key and the full address stay hidden.`,
      rationale:
        'The design call "The model list of a login": the Agents tab shows the saved list with the login, and the key and the address stay write-only. The list is not a secret, so the line shows each model ID in full. With a saved list, the line on the models of the app that the endpoint list leaves out does not show, because the pickers offer the saved models and not the endpoint list. The mockups give no way yet to change the list of a connected login: as for the address and the key, Cal removes the login and connects it again.',
      props: { form: 'none', ownEndpoint: 'model-list-saved' },
    },
  ],
})
