import { defineScreen } from '@mokly/mokly'
import { productName } from '../../../../../../../../src/shared/brand'
import { OrgSettingsScreen } from '../../../../../screens/OrgSettingsScreen'
import {
  acmeSettings,
  orgSettingsSchema,
} from '../../../../../screens/orgSettingsState'

export const orgAgentsEndpointModels = defineScreen({
  title: 'Model list of the org endpoint',
  description:
    'The app read the model list of the gateway of Acme, and the list does not name Fable 5.1, a Claude model of the app. Under "Own endpoint at llm.acme.example.com", the Claude row says "Fable 5.1 is hidden from the model pickers on this login, because this endpoint does not list it." The line under it gives the model ID and the time of the last read: "Its model ID is claude-fable-5-1. Checked 12 minutes ago." Refresh reads the list again. The line names the pickers on this login, because the pickers of a session on the personal login of a member do not follow this list. Only an admin sees the line and Refresh, because only an admin can change the endpoint.',
  relatedDocs: [],
  propSchema: orgSettingsSchema,
  props: { ...acmeSettings, tab: 'agents', orgModels: 'unlisted' },
  render: (props, context) => (
    <OrgSettingsScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'v1-added',
      title: 'Codex address saved with /v1',
      description: `Connect of the Codex form on Own endpoint leads here. Claude runs on the gateway of Acme, saved as https://llm.acme.example.com. Cal typed the same address in the form of Codex and pressed Connect. The gateway serves the OpenAI Responses API only under /v1: https://llm.acme.example.com/models gives no model list, and https://llm.acme.example.com/v1/models gives one. So the save stored https://llm.acme.example.com/v1. Without /v1, each Codex turn on the org login fails with HTTP 404. Under "Own endpoint at llm.acme.example.com", the Codex row says "${productName} added /v1 to the address, because the endpoint lists its models there." The tab shows only the host, so the note tells Cal that the saved address differs from the typed one. The note stays until the page reloads, and a later save or Remove clears it. The list names every Codex model of the app, so the row shows no model line.`,
      props: { orgModels: 'v1-added' },
    },
    {
      slug: 'read-failed',
      title: 'Model list not read',
      description: `Cal pressed Refresh on the Claude row, and the gateway of Acme refused the key. Under "Own endpoint at llm.acme.example.com", the row warns: "${productName} couldn't read the model list of this endpoint. Check the address and the key." Refresh, beside the warning, reads the list again, and a read that works removes the warning. A reload of the page, a later save, or Remove also removes it. The app stores no mark of a failed read, so a failed read in the background shows nothing. The warning has an icon and words, so it never depends on colour alone. The last list that the app read names every Claude model of the app, so the row shows no model line.`,
      props: { orgModels: 'read-failed' },
    },
    {
      slug: 'read-failed-unlisted',
      title: 'Last list kept after a failed read',
      description:
        'As in app/org-settings/agents/endpoint-models/read-failed, the gateway refused the key at the Refresh of Cal. The last list that the app read, 12 minutes ago, does not name Fable 5.1, and a failed read keeps that list. So the Claude row shows the warning with Refresh, then "Fable 5.1 is hidden from the model pickers on this login, because this endpoint does not list it." and "Its model ID is claude-fable-5-1. Checked 12 minutes ago." The row has one Refresh, beside the warning, because one read changes both lines, and the failed read is what a new read can change.',
      props: { orgModels: 'read-failed-unlisted' },
    },
  ],
})
