# Session links

This doc holds the requirements and the decisions in force for the link
of each session: its address, what it opens, and Copy link in the tab
menu. It belongs to [Agents and sessions](agents-and-sessions.md#sessions).
The terms are those of the [architecture doc](../architecture.md#terms).

## The link of a session

- Each session has a link: the address of the session at the app origin,
  such as
  `https://app.conductive.build/orgs/<org ID>/workspaces/<workspace ID>/sessions/<session ID>`.
- The link names the org, the workspace, and the session by their IDs, as
  the link of a workspace does. Reason: the file tabs already have
  addresses under their workspace.
- A session link opens its workspace and shows that session. The address
  then becomes the link of the workspace. Reason: the session tabs keep
  their behaviour, and the address does not follow the shown tab.
- A link to a closed session reopens that session and shows it, as an
  entry of the session history does. In a read-only workspace, the link
  shows the stored chat of the session as a tab in this browser only, and
  reopens nothing. The user chose this on 13 November 2026.
- Reason: a press on a session chip must show its session, and agents
  close the sessions that they start when the work ends. A link that
  opens only the workspace of a closed session was rejected, because the
  press then shows nothing. A reopen only for a press on a chip was
  rejected, so that each session link works the same way.
- A reopen shows the tab again to every member, because the members share
  the sessions of a workspace.
- A link to an unknown session opens the page of its workspace, as a
  workspace link does. When that workspace already shows, its shown tab
  stays.
- A session link in chat text shows as a session chip, as
  [Session chips](workspace-links.md#session-chips) says.
- The agent tools give the link of each session that they name, as
  [The calls](session-calls.md#the-calls) says.
- Copy link in the tab menu of a session tab copies the link of that
  session, also in the Mac app and in a read-only workspace. The link has
  the origin of the link of its workspace.
- The menu closes at the press. After the copy, a toast says "Link
  copied". When the copy fails, the toast says "The link didn't copy. Try
  again." These are the words of
  [Copy link](workspace-menu.md#copy-link) in the workspace menu.
- Copy link does not change the shown tab, as a copy of a transcript does
  not.
- Copy link in the workspace header still copies the link of the
  workspace, with no session. Reason: the header names the workspace.
