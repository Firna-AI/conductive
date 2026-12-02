# Show a line while a session watch waits

Status: Active. On branch `calummoore/agent-waiting-indicator-7hve`, no pull request yet. The pull request that completes the work deletes this plan, as the `plans` skill says.

An agent can watch one turn of another session with `watch_session` or `conductive sessions watch`, then end its reply. When the watched turn ends, the Worker adds the wake line "A turn finished in [chip]" to the calling session and starts a turn there. Until that wake, the chat of the calling session shows nothing. So a member cannot tell a session that waits from a session that is done. This change shows a muted line "Waiting for a turn in [chip]" for each watch that waits. When the wake arrives, the wake line shows in the same place.

The change does not add a waiting state to the session list, the session tab, or the workspace. It adds no call that lists or cancels a watch. It changes no rule of delivery, Stop, or resume.

## Decisions

### Waiting-line decision 1: Show a line while a watch waits

Cal asked on 1 December 2026: "it would be nice if we could see a small line when the agent waits for another session ... once it wakes the same line would update to the current line". The brainstorm notes are in `.context/waiting-line/brainstorm.md`.

- **Root question:** How does the chat of a calling session know that a watch waits, and when that wait ends?
- **Options:**
  - **A.** The app finds `watch_session` tool calls with the result `watching` in the transcript. It shows a line until a wake with the same watch ID or a Stop line appears. This option does not see the CLI form, which runs inside a shell call. It depends on the result text and on the tool names of each agent. It leaves a line waiting forever when no wake is sent. Effort: Medium.
  - **B.** The Worker records each waiting watch in the calling session and sends it to the open tabs. The wake, a Stop, and a wake that is not sent remove the record. Effort: Large.
- **Left out:** A line in the history at the place of the call, changed in place at the wake. It puts the wake line above the agent's reply, and the new turn shows below that reply. A waiting state on the session tab or the session list does not meet the request for a line. Changing nothing does not meet the goal.
- **Choice:** B. Cal answered "1 = B" on 1 December 2026. Reason: only the Worker knows every way that a wait ends, so the line is never wrong.

## Design

### Design calls

These are my calls, made on 1 December 2026, unless a line says otherwise.

- The line reads "Waiting for a turn in", then the session chip of the watched session. It uses the centred, muted style of `WakeLine`. Reason: the wake line takes the same place, so the change at the wake is small.
- The waiting line uses the `Bell` icon, and the wake line keeps `BellRing`. Reason: the bell rings when the wait ends, so the two lines read as one line that changes.
- Each waiting watch gets its own line, in the order in which the watches were set. Reason: each line then changes into its own wake line.
- The waiting lines sit below the last item of the chat, also while a turn of the calling session runs. They move down as new items arrive. Reason: the wake line shows at its place in the order of events, which is the end of the chat at the time of the wake.
- An explicit Stop of the calling session removes its waiting lines and adds no line. Reason: the Stop drops those wakes, and the protocol rejected a line for a wake that is not sent.
- A wake that the Worker does not send, such as a wake to a closed session, removes its waiting line too.
- The waiting line is live state, not history. A copy of the chat, `read_session`, and the agent get no text for it. Reason: the agent set the watch itself, and a copy must not show a wait that ended long ago.
- The waiting watches travel as an optional field `waitingWatches` on the session record, not as a new chat event. Reason: the first load of a workspace and each `session.updated` event carry the session record. An event can sit in a history page that the app has not loaded yet. Older copies of the app ignore an unknown field of the session record.
- The calling workspace holds the waiting records. The tool route writes the record there after the watched workspace sets the watch. Reason: Stop, the wake, and a wake that is not sent all run in the calling workspace, so each can remove the record in the same transaction.
- A failed write of the waiting record does not fail the watch call. The Worker logs a warning, and the watch still wakes the session. Reason: the line only helps the member, and the wake is the requirement.
- The write needs an existing session with the same Stop nonce and no receipt for the watch. A fast wake or a Stop can arrive before the write. A wait can be saved during an idle close. The session can reopen before delivery checks whether it is open.
- The tool session summary and the other tool replies do not include `waitingWatches`. Reason: the protocol says that no call lists a watch.
- On 2 December 2026, the review fix took the waiting order time from the tool route clock before registration. Replies from watched workspaces can arrive out of order. This keeps the calling turn reply compatible during a deploy. Equal times follow the event number of the first write. A repeat keeps the earlier time for its watch ID.
- On 2 December 2026, the review fix separated waiting records from saved sessions. Session reads check wake receipts and Stop nonces. This ends waits even when the previous Worker processed the wake or Stop.
- On 2 December 2026, the review fix used `AgentSessionFields` in both `Session` and `AgentLinkedSession`. Flattening preserves the session fields and their wire format. The Worker's explicit field pick lets the compiler check that it accounts for each stored field.
- On 2 December 2026, the review fix moved the waiting list of the app into the transcript fold, as `Transcript.waitingWatches` beside `retryMessageId`. Each session record sets it at its place in the event order, and a wake removes its watch. Reason: the wake line and its waiting line then never show together, also when the record comes later or a replay page splits them. The list is still not a transcript item, so work folds and copies never show it.
- On 2 December 2026, the review fix made one content check, `showsContent` beside `TranscriptView`, for the tab and the explanation popover. It counts the waiting list. Reason: a known wait stays in view while the first history page loads or after it fails.
- On 2 December 2026, the review fix gave each waiting chat of the dev fake one owner, the calling session. Reason: in the Worker, only the calling session lists its waits.
- A call of the mockup milestone, 2 December 2026: the waiting form of `WakeLine` is its own part, `WaitingLine`, beside `WakeLine` in `src/ui/components/chat/`. It has the style of `WakeLine`, and it takes its words from `waitingWords` in `wakeCopy.ts`. Reason: the waiting line takes only the chip, with no end and no end reason. So its own part keeps the props of each line exact, and the props of `WakeLine`, which the app uses, stay the same.
- A call of the mockup milestone, 2 December 2026: while a turn of the calling session runs, the waiting lines sit above its working line, the line with "Working" and the time. Reason: a wake during a turn joins that turn there, as `app/chat/wakes/during-turn` shows. So the wake line takes the place of its waiting line.
- A call of the mockup milestone, 2 December 2026: on a phone, the waiting line wraps as the wake line does. "Waiting for a turn" stays on the first line, and "in" moves to the next line with the whole chip. Reason: at the wake, only the first line changes. The phone view of each screen shows this, so the phone width needs no screen of its own.
- A call of the UI milestone, 2 December 2026: the waiting lines sit below the messages of the member that wait for their send, and above the working line and the start steps of the cloud computer. Reason: a message that the member sends then shows above the lines at once, and it does not move when the stream shows it.
- A call of the UI milestone, 2 December 2026: the app reads `waitingWatches` with tolerance. A list that it cannot read reads as none, and an entry that it cannot read is left out, so the other lines still show. The session record stays readable. Reason: the lines only help the member, and older Workers and odd data must keep working.
- A call of the UI milestone, 2 December 2026: the popover of an explanation shows the waiting lines of its session too. Reason: the popover shows the chat of the explanation as its tab shows it.

### Data

- The Rust type `SessionWatchWaiting` holds the watch ID, watched workspace ID, watched session as `AgentSessionLink`, watched turn ID, and tool route time.
- The browser session has the optional field `waiting_watches: Vec<SessionWatchWaiting>` with `#[serde(default, skip_serializing_if = "Vec::is_empty")]`. The Worker stores each wait by calling session ID and watch ID, with its Stop nonce and first write order.
- The stored session holds only its base fields. A rollback to the previous Worker shows no waiting lines. That Worker still sends eligible wakes. After redeploy, session reads omit waits with a wake receipt or an old Stop nonce.
- The workspace object uses the tool session fields for both its acceptance and the saved tool request receipt. The tool route uses the same field pick.

### Worker flow

1. The tool route captures its clock time. It reads the calling turn and its Stop nonce in the queue of the calling workspace.
2. The tool route calls `watchSession` on the watched workspace.
3. When the result is `watching`, the route passes the time, watch ID, calling turn, and watched session to the calling workspace.
4. The calling workspace checks the receipt, the Stop nonce, and that the session exists. It writes a separate entry for the watch and keeps the earliest time on a repeat. It emits `session.updated` with the checked list in route time order.
5. `acceptSessionWatchNotice` removes the entry in the same transaction that saves the wake, also when the receipt is `suppressed`.
6. `invalidateSessionWatches` removes every entry of the session at an explicit Stop. A close that stops a turn uses the same path.

Contract owners:

- [Session watches](../docs/protocol/session-watches.md) and its linked page [Session watch lines](../docs/protocol/session-watch-lines.md).
- [Chat and events](../docs/protocol/chat-and-events.md).
- The [mockup catalogue](../docs/mockups/catalogue-chat-and-automations.md) and the [turn ends design](../docs/mockups/design-turn-ends.md).
- The [chat README](../worker/chat/README.md) and the [UI README](../src/ui/README.md).

## Milestone 1: Mockups

Tags: mockup

Depends on: none

Add the waiting line to the shared UI and to the `app/chat/wakes` entry, so that the screens show the wait before the wake.

- [x] Add the words "Waiting for a turn in" to `src/ui/components/chat/wakeCopy.ts`, as `waitingWords`.
- [x] Add a waiting form of `WakeLine` in `src/ui/components/chat/`, with the `Bell` icon. Keep `BellRing` for the wake. The part is `WaitingLine`.
- [x] Add the screens in the new child page `app/chat/wakes/waiting`, in `docs/mockups/src/entries/app/chat/wakes/waiting/index.mockup.tsx`. `app/chat/wakes` showed five screens, the most that a page shows. So its four saved states moved into their own folders and kept their paths, as `app/chat/tables` did. The fixtures give the waiting watches in the shape of the planned `SessionWatchWaiting`, in `docs/mockups/src/fixtures/waitingConversations.ts`.
  - [x] One waiting line after the agent's reply.
  - [x] The same chat after the wake, with the wake line in the same place.
  - [x] Two waiting lines, one for a session in another workspace.
  - [x] A waiting line below a turn that runs.
  - [x] A phone width, with the chip on the next line, whole: the phone view of each screen.
- [x] Run `npm run mockups:check`. Smoke-test the changed screens with `npm run mockups:serve` and save screenshots under `.context/session-watch-waiting-line/`.
- [x] Update the design and the TODOs of this plan for each problem that the mockups show.

Evidence: `.context/session-watch-waiting-line/reports/m1-mockups.md`, with the screenshots in `.context/session-watch-waiting-line/shots/`.

## Milestone 2: Documentation and protocol

Depends on: 1

State the waiting line as a requirement, with waiting-line decision 1.

- [x] Add a section "The waiting line" to `docs/protocol/session-watches.md`. It gives the words, the place, the removal at the wake, at a Stop, and for a wake that is not sent, and that copies and agents get no text for it.
- [x] Add the waiting line to "What the chat shows" in `docs/protocol/chat-and-events.md`. Keep the rule that background work shows no wait line.
- [x] Update `docs/mockups/design-turn-ends.md` and `docs/mockups/catalogue-chat-and-automations.md` for the new screens and the waiting form of `WakeLine`: the child page `app/chat/wakes/waiting` with `WaitingLine`, and the four saved states of `app/chat/wakes` that moved into their own folders and kept their paths. Add `app/chat/wakes` to the folders in `docs/mockups/catalogue.md` that show only their canonical screen.
- [x] Update `worker/chat/README.md` with the waiting record and its owner.
- [x] Read both legal pages and each public guide in `src/marketing/docs/` in full. Update each sentence that restates a changed fact. No sentence restated a changed fact, so they did not change.

Evidence: `.context/session-watch-waiting-line/reports/m2-docs.md`.

## Milestone 3: Waiting records in the Worker

Depends on: 2

Record each waiting watch in the calling session, and remove it at each end of the wait.

- [x] Add `SessionWatchWaiting` and the optional `waiting_watches` field of `Session`. Run `cargo run -p cnd-runner-interface --example export_bindings`.
- [x] Add the calling-workspace method that saves an entry after it checks the receipt, the Stop nonce, and that the session exists.
- [x] Call it from `worker/tools/session-watch-route.ts` after a `watching` result. Log a warning and keep the reply when it fails.
- [x] Remove the entry in `acceptSessionWatchNotice` for an accepted and for a suppressed wake.
- [x] Remove all entries of the session in `invalidateSessionWatches`.
- [x] Check that tool replies do not include `waitingWatches`.
- [x] Add Worker tests: a watch adds one entry, a repeat adds none, a wake removes it, a suppressed wake removes it, a Stop removes it, a fast wake before the write adds none, and a watch in the same workspace works.
- [x] Run the Rust checks and the targeted Worker tests.

## Milestone 4: Waiting lines in the chat

Tags: ui

Depends on: 3

Show the waiting lines from the session record.

- [x] Read `waitingWatches` in `readSession` in `src/chat/api/read-chat.ts`. A record without the field reads as no waiting watches.
- [x] Show one `WaitingLine` for each entry below the last item of the chat, above the working line of a turn that runs, with the session chip of the watched session.
- [x] Add DOM tests: the line shows, it moves below a new message, it goes away at the wake and the wake line shows, and it goes away at a Stop.
- [x] Check the chat in a browser with `npm run dev`. Save screenshots under `.context/session-watch-waiting-line/`.

Evidence: `.context/session-watch-waiting-line/reports/m4-ui.md`, with the screenshots in `.context/session-watch-waiting-line/app/`.

## Milestone 5: Verification, commit, review, and pull request

Depends on: every other milestone

- [x] Run `npm run check` and the Rust checks named in `CLAUDE.md`.
- [x] Commit with Conventional Commits and push the branch.
- [x] Review the complete local diff against `origin/main` with the `implementation-review` skill after the push. Report the findings, then apply the fix rule: fix the `fix now` findings, record follow-up items under `plans/follow-ups/` for the rest, re-review once, and report.
  Evidence: `.context/session-watch-waiting-line/gate/` and `.context/reviews/calummoore/agent-waiting-indicator-7hve/`. The local gate passed before the review; after the review fixes, only unrelated Worker tests timed out at 15 s on this 4-core computer, also without the change.
- [x] Delete this plan when the `plans` skill says, under "Deleting the plan".
- [ ] Open the pull request. Its description gives the decision and the design calls of this plan with their dates, a permalink to this plan, and the follow-up items that the change adds.
