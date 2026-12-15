# Own endpoint login mockups

[Logins](logins.md) describes the shared account controls.

- An own endpoint login sends the turns of its agent to a gateway or a
  proxy that the user chose, from decision 1 A of the own endpoint plan.
  The model gateway in the Worker, not the cloud computer, sends each model
  request of those turns to the endpoint, with the key, so the cloud
  computer gets neither. Its form asks for the address of the endpoint and
  its key, and the app stores both encrypted. `EndpointFields` in
  `src/components/settings/` draws the fields, as `app/account/own-endpoint`
  and its `codex` variant show.
  - The form says that the endpoint must serve the Anthropic Messages API
    for Claude, or the OpenAI Responses API for Codex. It names no model,
    because the pickers on the login offer the models of the endpoint, from
    OpenCode decision 4 F, which the user chose on 15 December 2026 in
    place of the hiding rule of decision 10 G of the own endpoint plan.
    The app reads the model list of the endpoint, and the owner's pickers
    offer each model of the list, as `app/account/endpoint-models` and
    `app/chat/endpoint-models` show. A model that the operator also lists
    keeps its label and its efforts. Each other model shows its model ID,
    and it runs at its default effort, which shows as Default. On an org
    endpoint, every picker of a session or a new session on the org login
    follows the list (decision 3 A of the org logins plan), as
    `app/chat/endpoint-models/org` and
    `app/automations/automation/new/org-models` show. The model menu also
    leaves out each favourite on a model that the list does not name, as
    `app/model-favourites/endpoint` shows. Preferences greys such a
    favourite only for an own endpoint of the member, as
    `app/model-favourites/preferences/hidden` shows.
  - The Models field under the key holds the model list of the login, from
    the design call "The model list of a login" of the OpenCode plan.
    `ModelListField` in `src/components/settings/` draws it, as
    `app/account/model-list` shows. Its menu suggests the models of the
    endpoint list, each by its model ID, with the label of the operator
    after a model that the operator lists. Its text field searches them. A
    typed model ID that the list does not name gets one row that adds it,
    with a note to add it if the endpoint serves it, as
    `app/account/model-list/typed` shows. Such a turn fails with the
    cause that names the model ID and no host, as
    `app/chat/endpoint-models/typed` shows. When the form cannot read the
    list, a warning takes the place of the hint, and the field takes typed
    model IDs only, as `app/account/model-list/read-failed` shows.
  - With models in the field, the pickers on the login offer exactly those,
    as `app/chat/endpoint-models/saved-list` shows. With none, they offer
    each model that the endpoint lists. A connected login shows its saved
    models under its host, as `app/account/model-list/saved` shows, and
    `SavedModelList.tsx` beside `ModelListField` draws the line. The list
    is not a secret. The mockups draw the field on the forms of Claude and
    Codex. The form of OpenCode waits for OpenCode decisions 2 and 3.
  - The address is the base address of the endpoint. The placeholder gives
    an example, without `/v1` for Claude, and with `/v1` for Codex. One
    shared rule checks the address and builds the exact address of each
    request from it (decision 9 E of that plan). It keeps a query, and it
    drops a fragment, a trailing slash, and a final `/v1` of a Claude
    address. The hint names where the requests go, through the app, from
    the address in the field, such as https://gateway.example.com/v1/messages.
    When the rule changes the typed address, the hint first names the
    address that the form saves, such as "Saves as
    https://proxy.example.com", as `app/account/own-endpoint/typed` shows.
  - The rule accepts only an `https://` address with a public host name,
    because the gateway calls the endpoint over the internet. It refuses
    `localhost`, names of one label, internal names, the names of the app
    and of its previews, and a user name or a password in the address. It
    also refuses each IP address, IPv4 or IPv6, as the host, because a
    fetch from the Worker to an IP address can fail (decision 13 A of that
    plan). A host name that points to the IP address, such as
    `136.115.241.64.sslip.io`, works when the server has a certificate for
    that name. The form and the save use the same rule. Its refusal names
    the rule in plain words: "Use a public https:// address with a host
    name, without a user name or a password." The refusal takes the place
    of the hint under the address, and the key stays in its field, as
    `app/account/own-endpoint/refused` shows.
  - A connected own endpoint login shows its kind with the host of its
    endpoint under its row, such as "Own endpoint at proxy.example.com", so
    that a phone shows both in full. It never shows the key or the full
    address, as `app/account/own-endpoint/connected` shows. The part lives
    in
    [`src/ui/components/settings/LoginEndpoint.tsx`](../../src/ui/components/settings/LoginEndpoint.tsx).
  - When the typed address of a Codex endpoint gives no model list and the
    same address with `/v1` gives one, the save stores the address with
    `/v1` (Codex base decision 1 C, which Cal chose
    on 13 November 2026). A note under the host then says "Conductive added
    /v1 to the address, because the endpoint lists its models there." The
    page keeps it until it reloads, as
    `app/account/endpoint-models/v1-added` shows.
  - When the model list read of a save or of a Refresh fails, a warning
    under the host says "Conductive couldn't read the model list of this
    endpoint. Check the address and the key." It has Refresh, and it shows
    for both agents, as `app/account/endpoint-models/read-failed` shows.
    The page keeps it until a read works or the page reloads. A failed
    read in the background shows nothing. A failed read keeps the last list, so the row can also name the
    models that the list leaves out. The row then has one Refresh, beside
    the warning, as `app/account/endpoint-models/read-failed-unlisted`
    shows.
  - `EndpointRead.tsx` in
    [`src/ui/components/settings/`](../../src/ui/components/settings/)
    draws the note and the warning. The caller gives the warning its
    Refresh button, so that the app can give the button its own action.
    `endpointReadCopy.ts` beside it holds the words of both and of Refresh,
    with the product name from [`brand.ts`](../../src/shared/brand.ts). The
    app and the mockups import both. `EndpointDetails.tsx` in
    `src/components/settings/` puts the lines under an own endpoint login
    in order, and gives the row its one Refresh. The Agents tab of the org
    settings uses it too. There its `owner` is the org, so the model line
    names the pickers on the login, and its `readOnly` shows a member only
    the kind, the host, and the saved models.
  - In a session on the own endpoint of another member, the bar of the
    composer names the login as for every login, such as "Cal's login".
    It names no host, because the members of an org trust each other with
    their logins (decision 5 of the own endpoint plan, which Cal changed on
    10 November 2026). A session on an org endpoint names the org in the
    same way, such as "Acme's login".
- An admin connects an own endpoint as the org login of an agent, on the
  Agents tab of the org settings, with the same fields and the same
  address rule, as `app/org-settings/agents/form/endpoint` and
  `app/org-settings/agents/form/refused` show. This comes from decision
  1 B of the org logins plan, which the user chose on 16 November 2026.
  The connected org login shows the host of its endpoint, as a personal
  one does. Only an admin sees the models that its list lacks, with
  Refresh, and the line names the pickers on that login, as
  `app/org-settings/agents/endpoint-models` shows. A design call of
  17 November 2026 in that plan also shows the admin the note after a
  Codex save that added `/v1`, and the warning after a model list read
  that failed, as the account shows them. The `v1-added`, `read-failed`,
  and `read-failed-unlisted` variants of that page show them. An admin
  fills the Models field of an org endpoint as on the account, as
  `app/org-settings/agents/model-list` shows. A member sees the kind, the
  host, and the saved models, and never the key, the full address, the
  models that the endpoint list lacks, the note, or the warning, as
  `app/org-settings/agents/member/endpoints` and
  `app/org-settings/agents/model-list/member` show.
