# Chat integration

This guide belongs to [the chat](README.md). It gives the rules of the
props and the callbacks of `WorkspaceChat`, the hooks, and a chat that the
app keeps. [Use it in the app](README.md#use-it-in-the-app) shows how to
mount the chat.

- `client` and `subscribe` must be stable. A new one starts a new chat.
  `client` is an `ApiClient`: `AppServices.api` in the app, or one from
  `createApiClient` over a fake.
- Each call of the chat goes through that client. A failure shows the
  message of its `ApiError`, such as the message of the Worker. A reply that
  a reader of the chat refuses shows "The request failed. Try again."
- `subscribe(target, afterEventNumber, listener)` opens the stream of
  `workspaceEventsPath` after the event number. In the app, it opens
  `AppServices.events`. It gives each message to `listener.message`, the
  stored history first, and calls `listener.closed()` when the connection
  drops. The chat checks each message as `unknown`.
- The chat reads the signed-in user from the account route and the members
  of the org from the members route, or it takes both from its `sources`,
  as [A chat that the app keeps](#a-chat-that-the-app-keeps) says. A
  stopped turn then says "You stopped the agent" to the member who pressed
  Stop, and names that member to the others. When the members do not load,
  it names nobody but the reader.
- `onWorkspaceChange` gets the workspace record after each change: its state,
  and the title that the backend gives it through `workspace.title` and
  `workspace.updated` events. The header and the list of the app show it.
- A new workspace and each new session have no name: the `name` of the
  workspace record and the `title` of the session record are null. The
  tabs, the session history, the line of a linked session, and the header
  and the list of the app then show "Untitled", from `nameLabel` in
  `src/shared/name-label.ts`, as
  [Workspace and session names](../../docs/protocol/agents-and-sessions.md#workspace-and-session-names)
  says. "New session" names only the action of +: its label, the heading
  of the empty chat, and the spoken name of the icon that marks each model
  and each favourite of the other agent in the model picker.
- Each tab shows the `title` of its session record. The backend provides
  the titles that the mockups show. The title from the first message names
  the workspace and its first session, as
  [The title of a new workspace](../../docs/protocol/workspace-and-session-names.md#the-title-of-a-new-workspace)
  says. Each other session takes the first line of its first message with
  text as its
  title, as [Sessions](../../docs/protocol/agents-and-sessions.md#sessions)
  says. A name that a member set never changes. The development page does
  the same.
- The rename field of a session with no title starts empty, with
  "Untitled" as its hint, so the label never becomes the name of the
  session. An empty field keeps the old name.
- `renderTab(tab)` renders a file, diff, or Preview tab of the saved view,
  such as an open file or the page of a port. Its `title` is the name of the tab, as a screen reader reads
  it from the tab, with each secret value hidden, such as "app.ts changes"
  for a diff. The tab menu and the status of the row name the tab by it,
  and the chat takes no name from a path. Its `draw(draw)` draws the tab
  by the same name. The host draws the temporary tab of the saved view with
  its title in italics, and the tab adds "temporary" after its name. The
  `title` of that tab stays the name alone, as
  [The title of the tab](../../docs/protocol/temporary-tabs.md#the-title-of-the-tab)
  says. For `draw.kind` `row`, it draws the tab at its place
  in the row: it spreads `draw.item` on the `<li>` of the tab and
  `draw.close` on the wrapper of its Close button, and gives
  `draw.link.ref` to the link of the tab. These hold the handlers, the
  classes, and the refs of the drag, of the tab menu, and of the scroll of
  the row. The ref of the link gives the tab the focus back after a move
  from the tab menu. For `lifted`, it draws the copy that a drag lifts
  above the page: the icon and the whole title, with no link and no Close.
  Its `show()` shows the tab, as a plain click on its link does, for the
  keys of Previous tab and Next tab. Its `keep` keeps the temporary tab in
  its place, as a double-click on the tab does, for Keep open of its tab
  menu. The host gives `keep` only to the temporary tab of the saved view,
  and null to each kept tab, whose menu then has no Keep open. The chat
  calls it and saves nothing of its own. Its `copyPath` copies the real
  path of the file of the tab, for Copy path of its tab menu, also in a
  read-only chat. The host gives null to a tab whose label hides a secret
  value or is not known yet, whose menu then has no Copy path. The host
  gives the key of Close tab to its shown tab itself, as the shell does in
  `FileTab` and `PreviewTab`. A Preview tab has no path, so its
  `copyPath` is null.
  Without `renderTab`, the row shows only the session tabs, as on a phone.
  `components/tab-row.ts` holds these types.
- `onOpenDiff` gets the real path of a changed file of a finished turn. The
  chip of the file shows the label of its path, `displayPath`, which hides
  each secret value, as [Labels of paths](../files/labels.md)
  says.
- `mentions` gives the composer the files and folders of the workspace for
  the list of `@`, and the open of a file chip, as `ChatMentions` in
  `mentions/MentionsContext.tsx` says. `files` is a store of the kept file
  tree: the `WorkspaceFiles` of the Files screens fits it. `openFile`
  opens a file as a press in All files does, `showFolder` shows All files
  with a folder open, and `href` gives the address of the page of a chip.
  `skills` is a store of the latest skill lists of the workspace, for the
  list of `/` and the skill chips. Its snapshot is `MentionSkills` of
  `mentions/mention-skills.ts`: loading, unavailable, or the list of each
  agent. The shell gives `WorkspaceSkills`, which follows the
  `skills.updated` events of the workspace stream.
  `skillTabs` opens the skill tab of a skill chip, and gives its address:
  a press on the name of a chip of the composer, or on the whole chip of a
  sent message. The chip names the skill of the agent of the model of the
  composer, or of the choice of the sent message, else of the other agent,
  as [Skill chips](../../docs/protocol/skill-mentions.md#skill-chips)
  says. The shell gives the navigation of its skill tabs. Without
  `skillTabs`, a skill chip opens nothing.
  Without `mentions`, the composer has no list of `@` and no list of `/`,
  and a message shows each skill text as text. A message then shows each
  mention of a file or a folder of the workspace as text, as
  [Chips of files and folders](../../docs/protocol/file-mentions.md#chips-of-files-and-folders)
  says. The chip of each attached file of the message still shows, but it
  opens nothing.
- `onOpenPage` gets the page of a workspace chip or a session chip in a
  sent message, an answer, or a stop line, such as
  `/orgs/acme/workspaces/<id>/files`, after a plain click. The app opens it
  in the same window. A click with a modifier key stays with the browser,
  as for each link of the app.
  Without `onOpenPage`, a chip is a plain link. The app then shows the
  session of a session address with `ChatController.showAddress`.
- The other links of sent messages and answers open through the link
  opener of the app shell, `LinkOpeningProvider` of
  `../shell/ui/text-links.tsx`, around the chat. It gives the origin of the
  app host, the check for a page of the app, and the port previews of the
  workspace, or none where no server runs. A link of the app opens its
  page as an `AppLink` does, through the navigation of the app. The
  workspace screen gives it, as
  [The chat of the workspace](../shell/workspace/screen-parts.md#the-chat-of-the-workspace)
  says. Without it, as on the development page, each link opens a new
  tab.
- `content` takes a page that the app shows in place of the chat of the
  open session, such as an open file. The session tabs and the overlays
  stay, and no session tab is the current one.
- `kept` takes parts that the app keeps mounted under the chat or the
  `content`, such as the pages of the Preview tabs, so a page stays loaded
  while another tab shows. The app hides each part that does not show.
- The controller's `updateView(change)` changes the saved view with a
  change of the app, such as an open file tab or the list of the Files
  panel. It saves through the same writer as the session tabs, so a later
  write of the chat keeps the change. Until the load reads the view, it
  changes nothing, so the saved tabs stay. In a read-only workspace,
  archived or shown read-only by the app, it changes the view in the
  browser only, and sends no write.
- `host` takes the start steps and the sandbox bar that the app draws, as
  `ChatHost` in `components/session-parts.tsx` says. The chat places them.
  The bar takes the place of the composer of a tab, and of the follow-up
  field of the popover of an explanation.
  `keepsComposer` keeps the composer under the bar, as after a failed first
  start. Without a host, the chat draws both from its own record of the
  workspace, with the message that the workspace saved for a failed start.
  `host.tools` gives the tools of the composer, such as Capabilities, as
  `ComposerTool` in `components/ComposerTools.tsx` says. A computer shows
  the icon of each tool after the attach button, and a phone holds Attach
  files and the tools in the menu of one + button. Without tools, the bar
  keeps its attach button on a phone too. `host.notice` gives a notice of
  the app over the composer, such as a grant of the Mac that did not start
  after a create. A read-only chat shows none.
  `host.github` gives the branch of the GitHub state that the app shows,
  with its optional label. The New session text takes that label only when
  that GitHub branch equals the workspace branch of the chat's own record.
  Otherwise it names the real workspace branch. The workspace screen gives
  the banner of its ready GitHub state.
- `readOnly` says that the workspace takes no write, such as while its org
  is suspended. The app gives `WorkspaceContext.readOnly`. The chat then
  shows its history, as an archived workspace does, and the host's bar
  takes the place of the composer.
- `composerFocus` asks the message field of the composer to take the focus
  once, as `ComposerFocus` in `components/composer-requests.ts` says. The
  app gives it after a click on the workspace in the sidebar, and after
  Add to chat of the Files panel on desktop, from
  `AppModel.composerFocus`. The request waits until the composer shows,
  such as after the first load of the chat. The field then takes the focus
  only while the focus is still on the element of the request, or on no
  element. Either way the composer calls `done`, so the app drops the
  request. A request that waits while the composer does not show, such as
  in a read-only chat, stays until another request replaces it.
- `copy` gives the clipboard, the clock, and the timers of a copy of a
  transcript from the tab menu. The app gives its `AppServices`, so a copy
  writes through `AppServices.copy`. It must be stable, because it keeps
  the text of a copy that the clipboard refused for one minute, as
  `copyTranscript` in `transcript-copy.ts` says. Without it, the chat uses
  `browserCopy`: the clipboard of the browser, `Date.now`, and its timers.
- `clock` gives the time of the durations and the relative times, such as
  `AppServices.now` in the app. Each live time, such as the time of a
  running turn, moves on each second while it shows, in each chat that
  shows it, such as the popover of an explanation. Without it, the chat
  reads `Date.now`. Its `timeZone`, such as `AppServices.timeZone` in the
  app, gives the time of day of a wake-up in the local time of the reader.
  Without it, the chat takes the time zone of the browser.
- The chat shows the result of a copy in a toast of `@firna/ui`: through
  the `ToastProvider` of the host, such as the one of the app's
  `ThemeRoot`, else through its own, at the bottom right of the window.
- Render the chat inside the Firna theme provider and the Graphite token CSS
  of `src/ui/theme.ts`, as `dev/main.tsx` does.
- The chat sets no CSS position, except on the message box of a composer,
  so the list of `@` lies just above the box, and on the text of a message
  that Explain reads, which holds the states of its marks and Explain by a
  selection. A dialog, a sheet, and the popover of an explanation cover or
  lie in the nearest positioned frame: the app frame. The lifted tab of a drag,
  and the tab menu on desktop, draw on `document.body` with a fixed
  position, because the row clips what it holds. The model menu, the
  session history on desktop, and the menu of Allow open beside their
  button, in the top layer, on
  [`PopoverSurface`](../shell/ui/PopoverSurface.tsx). So no box of the host
  cuts them, as `app/chat/menu-placement` in
  [the mockups](../../docs/mockups/catalogue-chat-and-automations.md) shows.
- The menus, the dialogs, and the sheets of the chat note themselves in
  the open layers of the app shell, from `../shell/ui/layers.ts`. So the
  key of the command palette closes an open menu, and does nothing while
  a dialog or a sheet is open. Outside the app, nothing notes them.
- The tab row, the composer, Explain, and the follow-up field of a popover
  offer their commands to the keys of the app through the
  [shortcut layer](../shell/shortcuts/README.md) of the shell, and their
  controls show the keys in their tooltips. Outside the
  app, nothing offers them, and the controls show no key.
- The Mac app shows two more parts of Mac commands outside the chat:
  `ThisMacSection` and `AllowAllBar`. [The Mac commands](device/README.md)
  say how to mount them.
- `useChatController` gives the controller and its snapshot to an app that
  composes `SessionTabs` and `SessionChat` in its own layout. Such an app
  takes the tabs from `rowOf` with the sessions of `tabSessions` and the
  shown tab of `shownTab`, and the session history from `chatHistory`, so
  an archived workspace navigates without a write. `chatHistory` puts the
  local close order of a read-only workspace before the stored end times,
  as [Read-only chats](loads-and-sends.md#read-only-chats) says. The app
  gives `SessionTabs` its `onCopy` from `useTranscriptCopy`, which needs a
  toast provider above it, such as `ChatToasts`.
- `useChatController` makes the controller through the shared
  `useWorkspaceStore` hook of [the web app](../app/README.md). The hook
  starts the controller after the render. It stops the controller at
  unmount. When a new controller replaces it, the hook stops the old
  controller before the new controller starts.

## A chat that the app keeps

`WorkspaceChatView` draws a `ChatController` that the app keeps, such as
across the pages of a tab. It takes the props of `WorkspaceChat` other than
the connection. The app makes the controller with a stable `client` and
`subscribe`, and calls `show` and `hide` itself:

- The first `show` loads the chat, as `start` does. A `show` after a failed
  load loads it again.
- A later `show` opens the stream again after its cursor. So the chat shows
  at once, and it reads no history, no session list, and no view again.
- `hide` closes the stream while the app shows another page. The chat keeps
  its sessions, drafts, transcripts, and cursor. Actions and loads that run
  still finish.
- A load that ends while the chat is hidden opens no stream until the next
  `show`.
- `stop` ends the controller, as at a sign-out. Late replies then change
  nothing.

The app can also give the controller `sources`, a `ChatSources` from
`state/sources.ts`. It gives the account, the org, the models, the
members, and the workspace list of the org from the models of the app.

- With sources, the load sends none of these four reads and writes none of
  these values. So no reply of an old read replaces a newer value of the
  app. The view read stays.
- Each change of a source shows at once, also while the chat is hidden. So
  a login that the account screen saves shows in a kept chat on a return.
- `start` copies the sources into the snapshot and follows them. `stop`
  ends the subscriptions. `hide` and `show` keep them.
- A chat without sources reads the four values at each load.
- The workspace list gives the chips their workspaces, with the archived
  ones, also the removed ones that left the list. So the chip of a removed
  workspace still opens its read-only chat. The chat watches the list from
  `start` or `show` until `hide` or `stop`, through `watchWorkspaces`,
  which the app connects to `OrgModel.watch('list')`. So the chips stay
  current on a phone, where no list is on the screen, and a hidden chat
  reads nothing. A chat without sources reads the list itself while it
  shows, with the wait of a shown list of the app, in
  `state/workspace-list.ts`.
