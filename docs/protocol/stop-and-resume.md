# Stop and resume

Status: one rule is not built yet. At a memory resume, the runner ends each turn that the app ended before it connects again. [Old runner connects before it ends turns](../../plans/follow-ups/runner-reconnects-before-ending-turns.md) builds it.

This doc holds the requirements and the decisions in force for the stop
and the resume of the sandbox of a workspace, and for the stops that keep
memory. It also covers the restart near day 14 of a stop.
[Disk line](disk-line.md) states the disk line
that keeps each saved disk small enough to resume. It belongs to
[Life of a workspace](workspace-life.md). The terms are those of the
[architecture doc](../architecture.md#terms). A decision number names a
dated record, as [Decision numbers](../architecture.md#decision-numbers)
says. A services decision number names a decision of the change that adds
[services](services.md). A skill tab decision number names a decision of
the change that adds [skill tabs](skill-tabs.md). A disk hold decision
number names a decision of the change that adds the
[disk line](disk-line.md). An instabox decision number names a decision of
the change that adds Instabox as the third sandbox provider, as
[Workspaces and sandboxes](workspaces-and-sandboxes.md) says.

## The stop

- A sandbox stops after the stop time without user activity on its
  workspace and without a running agent turn (decisions 11 and 29). This
  is the idle stop.
- The operator sets one stop time for every workspace of every org, on the
  [Settings tab](operator-section.md#the-settings-tab). The choices are 15,
  30, 60, 90, and 120 minutes. The stop time is 30 minutes until an
  operator changes it.
- Reason: the operator can then weigh the cost of idle sandboxes against
  the work of the users. Cal asked for this on 20 November 2026. Cal chose
  the fixed list, so that no typo keeps idle sandboxes running for hours.
  Any whole number of minutes from 5 to 240, and from 5 to 1,440, were
  rejected.
- A changed stop time reaches a running sandbox at its next activity, at
  the start or the end of a turn, or when its current stop time ends.
  Reason: the app then needs no call to each running sandbox. Cal chose
  this on 20 November 2026. A check of each running sandbox at once, a new
  time only for later starts, and a provider stop fixed at the longest
  time were rejected.
- Activity is input in the tabs of the workspace, such as typing, clicks,
  and scrolling. Terminal input is activity too.
- A request to a port preview is not activity (decision 293). A preview
  works while the sandbox runs, but it never makes the sandbox run longer.
  Reason: a page that polls by itself, or a page that a user forgot, must
  not keep a sandbox running. The user chose this on 16 November 2026. A
  count of only the page loads that the user starts, and a count of the
  user's clicks in the frame, were rejected.
- An open tab alone is not activity. An open connection is not activity
  either, such as the live reload of a dev server.
- Reason: a forgotten tab must not keep a sandbox running, and a stop must
  not cut off real work.
- A [service](services.md) is not activity either (services decision 1 B).
  Its processes, its output, its reports, and the reads of its log never
  keep a sandbox running, as [Activity](services.md#activity) says.
- The provider also stops each sandbox by itself shortly after the stop
  time, in case the idle stop of the app fails. This is the backstop of
  the provider.

## Memory stops and cold stops

- Each stop keeps the files and the agent sessions of the sandbox.
- A cold stop ends every process in the sandbox. It also ends each
  service, with its definition and its log.
- A memory stop keeps every process, so that each program goes on at the
  resume. Examples are the services, the shells of the terminals with
  their commands, and the servers that agents started.
- On each provider that can keep memory, the idle stop and the backstop
  of the provider are memory stops (instabox decisions 3 C and 6 A). These
  providers are E2B and Instabox.
- Each other stop is a cold stop, such as Archive, a suspension, an org
  deletion, and [Restart](restart-the-software.md#restart) in the
  workspace header.
- The start after a Restart always boots cold, also on a provider that
  can keep memory (instabox decision 10 A). So no program from before the
  Restart goes on.
- Reason: a member comes back to the programs that ran before a stop for
  a time without use. Archive and a suspension still end each program, so
  their rules stay true.
- Boat has no memory stop, so each stop on Boat is a cold stop. Reason: a
  Boat resume within 10 minutes only sometimes gets the same machine back.
- A cold stop on each provider, a memory stop only on Instabox, a memory
  stop at each stop, and a memory stop unless the stop revokes the
  workspace token were rejected.
- A sandbox that holds memory boots cold at its next resume after an
  Archive, a suspension, or a revocation of its workspace token (instabox
  decision 6 A). So no program from before such an action goes on.
- Such a cold boot never runs the old programs again, also for a moment
  (instabox decision 16 C). Before each memory stop that the app starts,
  the app writes the unsaved files of the sandbox to its disk. So only a
  stop by the backstop of the provider can lose writes that were not yet
  on the disk, at such a cold boot.
- A resume with the memory, then a cold restart, was rejected, because
  the old programs then ran for some seconds. A cold boot with no write of
  the unsaved files first was rejected too.
- Risk: in a rare case, the provider loses the memory of a stopped
  sandbox. Its resume then boots cold, also after a stopped state that
  said that the running programs are saved (instabox decision 13 A). A
  fresh start shown for such a resume, and softer words for each memory
  stop, were rejected.
- The idle stop never lands in a turn, but the backstop of the provider
  can. Each stop ends a running turn as stopped, as
  [The end of the watched turn](session-watches.md#the-end-of-the-watched-turn)
  says.
- At a memory resume, the runner ends each turn that the app ended, before
  it connects again (instabox decision 14 B). Reason: an agent must not
  go on in a turn that the app already ended. A rule that only keeps the
  backstop out of a turn, and a turn that stays open through the stop,
  were rejected.
- No saved snapshot holds memory. The memory that a stop keeps never
  starts another sandbox, as
  [Saved snapshots and saved memory](what-a-sandbox-holds.md#saved-snapshots-and-saved-memory)
  says.

## The resume

- Opening a stopped workspace resumes its sandbox. A workspace whose owner
  is suspended does not start, as
  [Operator actions](operator-actions.md#starts-stops-and-builds) says.
- While the open of a workspace resumes its sandbox, the chat shows the
  composer, not the stopped bar with Resume. The same holds for the error
  bar with Try again when the open resumes after a later failed start. A
  bar shows if that Resume fails.
- The header of the workspace shows Starting from the open, before the
  reply of that Resume.
- Meanwhile the tools, and a file, diff, or skill tab without content,
  show that they wait for the sandbox, with no Resume, also on a phone.
  The file lists keep their saved copy, as during the start that follows,
  which [Start steps](workspace-life.md#start-steps) describes.
- Reason: the open already resumes the sandbox, so a bar that offers
  Resume for a moment is noise, and so is a Stopped state. Cal asked for
  these on 12 November 2026. Cal chose to keep the saved lists. A wait in
  place of the lists was rejected, because the saved lists can still be
  read.
- When a sandbox stops while its workspace is open, the tab shows the
  stopped state with Resume (decision 11).
- After a memory stop, the stopped state says "Your files, chat, and
  running programs are saved." After a cold stop, it says "Your files and
  chat are saved." So the words say what the stop kept (instabox decision
  13 A).
- A resume at once when the tab shows again was rejected. Resume avoids a
  start that the user did not ask for.
- Opening a file tab, a diff tab, or a [skill tab](skill-tabs.md) also
  resumes the sandbox, in the same cases as opening the workspace
  (decision 247). A click on a file or on a skill chip, on its tab, or on
  a link to it opens the tab. A move back or forward to its address opens
  it too.
- Reason: the tab can show its file or its skill only from a running
  sandbox, so the open asks for the start. A tab that showed the stopped
  state, or an error with Try again, until a member pressed Resume was
  rejected, because the open of the tab already asks for the file.
- For a stopped sandbox, and for one whose later start failed, each Resume
  that the open of a tab or a press on Resume or Try again asks for shows
  Starting at once in the workspace header (skill tab decision 5 B). This
  lasts until the reply of that Resume or a newer state of the sandbox.
  A failed first start is not such a case: its Try again starts a new
  sandbox, and it shows that it is busy until the reply, as the open of
  the workspace does.
- Meanwhile the tools, each Preview tab, and each file, diff, or skill tab
  without content show that they wait for the sandbox, with no Resume,
  also on a phone. The file lists keep their saved copy. The chat keeps
  its bar, whose Resume or Try again shows that it is busy.
- When that Resume fails, the header and these parts show the state of the
  sandbox again, such as the stopped state with Resume.
- Reason: the Resume already asks for the start, so a Stopped state with
  Resume until its reply asks for a start that already runs. The stopped
  state until the reply was rejected for that reason. A wait only in the
  file, diff, and skill tabs was rejected, because the header, the
  Preview tabs, and the tools would still show Stopped.
- Cost: after a press on Resume, a part shows the wait in place of a busy
  Resume button, also on a phone.
- A message from `send_message` or `create_session` of the agent tools
  also starts the sandbox (decision 260). It does so in the same cases as
  an open, and with the same checks. These cases are a stopped workspace
  and a workspace whose later start failed, such as a failed resume.
- An accepted written prompt of [Explain](explain.md) also starts the
  sandbox in the same cases, with the same checks.
- An accepted notice for a late Allow or value answer to a secret request
  also starts the sandbox in the same cases, with the same checks. The
  notice starts a turn in the asking session, as
  [Late answers](secret-requests.md#late-answers) says.
- An accepted wake of a watch also starts the sandbox of the calling
  session in the same cases, with the same checks. The wake starts or joins
  a turn there, as [Delivery](session-watches.md#delivery) says.
- A restack turn of the merge queue also starts the sandbox in the same
  cases, with the same checks, as
  [Restack turns](merge-queue-stack.md#restack-turns) says.
- A failed first start keeps waiting for Try again, as
  [A failed first start](create-a-workspace.md#a-failed-first-start)
  says. An empty session from the agent tools starts nothing.
- Reason: every member can already start each workspace of the org with an
  open. A delegated task then runs while no member watches.
- A message that waits until a member opens its workspace was rejected.
  Its task could wait for hours, and the agent that sent it would not learn
  why.
- A refusal of such a message was rejected, because it adds a refusal, and
  the agent must then ask a member to open the workspace.
- Each such start counts toward the starts that the orgs of its provider
  account share, as [The provider](workspaces-and-sandboxes.md#the-provider)
  says.
- While the sandbox is stopped, the chat history shows, and the stopped
  state takes the place of the composer.
- A resume starts no service, as [Lifetime](services.md#lifetime) says.
  After a memory stop, each service of the earlier run goes on.
- A memory resume gives the sandbox the settings of the org again, and
  each program that kept running keeps the values of its own start, as
  [A memory resume](startup-script-and-env-vars.md#a-memory-resume) says.
- A start that fails shows the error state with Try again. The chat history
  stays.

## The restart near day 14

- On Boat, near day 14 of a stop, the app starts the sandbox briefly and
  stops it again, so that Boat keeps its disk (decision 43). A workspace
  whose owner is suspended gets no such restart, as
  [Starts, stops, and builds](operator-actions.md#starts-stops-and-builds)
  says (decision 125).
- Reason: Boat can delete the disk of a sandbox that is stopped for more
  than 14 days, and a resume then fails.
- Each such restart uses a start and some minutes of the app's Boat
  account.
- A sandbox on E2B or Instabox gets no such restart. Reason: E2B and
  Instabox keep the disk of a stopped sandbox with no time limit.
- An archived workspace gets this restart only when Boat's 14 days end
  before the app deletes its sandbox, as
  [Archive](workspace-life.md#archive) says. So a sandbox that Archive
  stopped gets none.
- The restart of an archived sandbox gets none of the secrets of its
  workspace and its org, and it runs no startup script. It only resumes the
  sandbox and stops it again.
- Reason: Archive revokes the workspace token, and an archived workspace
  has no tools.
- The restart of an archived sandbox, and the restart of a workspace whose
  org is [deleted](delete-org.md), get no disk line, as
  [When the line applies](disk-line.md#when-the-line-applies) says.
- After a [Restore](workspace-life.md#restore), a workspace on Boat gets
  this restart again, near day 14 of its last stop. When that time has
  passed, the restart runs at once.
- An automatic Archive near day 14 was rejected, because the delete 14 days
  after an Archive loses unpushed work. A copy of the disk in the app's own
  storage was rejected, because the app would then hold a copy of each
  user's code.

## The disk line

- The sandbox of each workspace holds its disk under the disk line of its
  provider, when that provider has one, so that its saved disk stays small
  enough to resume (disk hold decision 1). [Disk line](disk-line.md)
  states the line of each provider, the hold that keeps it, a disk above
  the line, when the line applies, and the saves of the agent runner at
  the line.
