import { defineScreen } from '@mokly/mokly'
import { chosenModels, endpointLists } from '../../../../../fixtures/modelLists'
import { OrgSettingsScreen } from '../../../../../screens/OrgSettingsScreen'
import {
  acmeSettings,
  orgSettingsSchema,
} from '../../../../../screens/orgSettingsState'

/** Model IDs in a sentence, such as "A, B, and C". */
const listed = (ids: readonly string[]) =>
  new Intl.ListFormat('en', { type: 'conjunction' }).format(ids)

export const orgAgentsModelList = defineScreen({
  title: 'Models of the org endpoint',
  description: `Cal opened the form of Codex on Own endpoint, typed the address of the gateway of Acme, and pasted its key. The Models field holds two chips, ${listed(chosenModels.codex)}, and its text field has the focus. The menu under it suggests the Codex list of the gateway, each model by its model ID: ${listed(endpointLists.codex)}. A model that the operator lists also shows its label, such as GPT-6.1 Sol. The chosen models have a check. The hint says "The model pickers on this login offer these models. With none, they offer each model that the endpoint lists." Connect saves the org login with these models.`,
  rationale:
    'The design call "The model list of a login" of the OpenCode plan, from 15 December 2026: the form of each own endpoint login has the field, and an admin fills it for an org login. The field works as on the account, as app/account/model-list shows. The hint names the pickers on the login, because every member on the org login picks from its list (decision 3 A of the org logins plan). So an admin can keep the pickers of every member to the models that the org pays for.',
  relatedDocs: [],
  propSchema: orgSettingsSchema,
  props: { ...acmeSettings, tab: 'agents', agentForm: 'model-list' },
  render: (props, context) => (
    <OrgSettingsScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'saved',
      title: 'Saved model list',
      description: `Cal pressed Connect. Codex runs on the gateway of Acme, and under "Own endpoint at llm.acme.example.com" the Codex row says "The model pickers on this login offer ${listed(chosenModels.codex)}." Each model ID shows as code. Each picker on the org login offers these two models: GPT-6.1 Sol with its label and its efforts, and gpt-6-astra-mini by its model ID, at Default. The Claude row has no model list, so it has no such line.`,
      rationale:
        'The design call "The model list of a login": the Agents tab shows the saved list with the login, and the key and the address stay write-only. The line names the pickers on this login, as the line on the models that an endpoint list leaves out does, as app/org-settings/agents/endpoint-models shows.',
      props: { orgModels: 'model-list-saved' },
    },
    {
      slug: 'member',
      title: 'Saved model list, seen by a member',
      description: `Priya, a member who is not an admin, opens the Agents tab. The Codex row says Connected, with "Own endpoint at llm.acme.example.com" and "The model pickers on this login offer ${listed(chosenModels.codex)}." under it. Priya sees no Connect, Replace, Remove, or Refresh, and no line on the model list of the endpoint.`,
      rationale:
        'The design call "The model list of a login" says that the list is not a secret. The saved list says which models the pickers of Priya on the org login offer, so the mockups show it to every member, as the agent and the host. The line on the models that the endpoint list leaves out, and Refresh, stay with the admins, who can change the endpoint, as app/org-settings/agents/member/endpoints shows.',
      props: { orgModels: 'model-list-saved', viewer: 'member' },
    },
  ],
})
