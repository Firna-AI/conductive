import { defineScreen } from '@mokly/mokly'
import { productName } from '../../../../../../../src/shared/brand'
import { AccountScreen } from '../../../../screens/AccountScreen'
import { accountAgents, accountSchema } from '../../../../screens/accountState'

export const accountEndpointModels = defineScreen({
  title: 'Model list of an own endpoint',
  description:
    'The pickers of the owner of a personal endpoint hide each model of the app that the last list of the endpoint does not name. Before the first list, and when a list names no model of the app for an agent, the pickers show every model of the app for that agent. A session keeps its current model. Claude and Codex both run on Cal\'s proxy. The app read the model list of the proxy, and the list does not name Fable 5.1, a Claude model of the app. Under "Own endpoint at proxy.example.com", the Claude row says "Fable 5.1 is hidden from your model pickers, because this endpoint does not list it." The words say "does not list", not "does not serve", because the list of a gateway need not name every model that it serves. The line under it gives the model ID and the time of the last read: "Its model ID is claude-fable-5-1. Checked 4 minutes ago." The owner needs the exact ID to add the model to the endpoint. Refresh reads the list again. The list names every Codex model of the app, so the Codex row has no such line. With more hidden models, the same line names each one.',
  relatedDocs: [],
  propSchema: accountSchema,
  props: { ...accountAgents, ownEndpoint: 'unlisted' },
  render: (props, context) => (
    <AccountScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'v1-added',
      title: 'Codex address saved with /v1',
      description: `Claude already runs on Cal's proxy, saved as https://proxy.example.com. Cal typed the same address in the form of Codex and pressed Connect. The proxy serves the OpenAI Responses API only under /v1: https://proxy.example.com/models gives no model list, and https://proxy.example.com/v1/models gives one. So the save stored https://proxy.example.com/v1. Without /v1, each Codex turn on the login would fail with HTTP 404, because the gateway adds /responses to the base. Under "Own endpoint at proxy.example.com", the Codex row says "${productName} added /v1 to the address, because the endpoint lists its models there." The note names the list, not the API, because the read proves only the model list. The note stays until the page reloads, and a later save or Remove clears it. The list names every Codex model of the app, so the row shows no model line.`,
      props: { ownEndpoint: 'v1-added' },
    },
    {
      slug: 'read-failed',
      title: 'Model list not read',
      description: `Claude and Codex both run on Cal's proxy, and the proxy refused the key when Cal pressed Refresh on each row. Under "Own endpoint at proxy.example.com", each row warns: "${productName} couldn't read the model list of this endpoint. Check the address and the key." Refresh, beside the warning, reads the list again, and a read that works removes the warning. A reload of the page, a new save, or a Remove also removes it. The app stores no mark of a failed read, so a failed read in the background shows nothing. Otherwise an endpoint that serves its API but no model list would keep a warning that Refresh cannot remove. A Codex save that reads no model list, at the typed address or with /v1 added, stores the address as typed and shows the same warning under the Codex row. Before the first list that works, the pickers show every model of the app.`,
      props: { ownEndpoint: 'read-failed' },
    },
    {
      slug: 'read-failed-unlisted',
      title: 'Last list kept after a failed read',
      description:
        'As in app/account/endpoint-models/read-failed, the proxy refused the key when Cal pressed Refresh on each row. The last Claude list that the app read, from yesterday, does not name Fable 5.1, and a failed read keeps that list. So the Claude row shows the warning with Refresh, then "Fable 5.1 is hidden from your model pickers, because this endpoint does not list it." and "Its model ID is claude-fable-5-1. Checked yesterday." The row has one Refresh, beside the warning, because one read changes both lines. The last Codex list names every Codex model of the app, so the Codex row shows only the warning.',
      props: { ownEndpoint: 'read-failed-unlisted' },
    },
  ],
})
