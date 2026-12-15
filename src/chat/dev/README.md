# Development page

The development page of the chat runs it in a browser on the fake API. See
[the chat](../README.md) for the whole chat.

## Run it

Run the page from the repository root:

```sh
npx vite --config src/chat/dev/vite.config.js --port 5181 --strictPort
```

Then open `http://127.0.0.1:5181/src/chat/dev/`. This Vite configuration
serves the page with React on the fake API alone, without the Worker and its
sign-in gate.

The composer lists the files of the Files development page after `@`, and
a press on a file chip notes what the app opens. It lists the skills of
the `skills` option after `/`, for the agent of the chosen model. The page has no file tab,
so a press on the chip of a sent attached file also only notes its path.
The mentions also give a live picture reader over the Files development
fixtures, only while the sandbox runs, as the workspace screen does. The
chat reads stored pictures in each state, through `dev-stored.ts`: the two
screenshots that the fake holds have a stored picture for each message,
and each picture file that the page uploaded has one by its file ID. So a
stopped or archived sandbox shows those pictures, a press on them or on
the chip of an attached image opens the stored picture, and the image
whose read fails shows its link, or its label in an archived workspace.
An archived workspace gives the chat no files, as in the app. The tree
also holds two screenshots of the context folder, which `dev-pictures.ts`
draws in the browser, and a third screenshot whose read fails. Each read
of a picture waits 2.5 seconds, as a read over the network does, so the
box of its label shows first. `public/hero.png` is a PNG fixture of one
pixel. The reader uses the fake file routes and runs no cloud computer.
The page has no workspace screen, so each link of chat text opens a new
tab, also a local address and a link of the app.
As in the app, the chat takes a drop of files anywhere on its column for
its message box, and a drop of files elsewhere on the page does nothing.

`npm run dev` also shows the chat, in the workspace screen of the whole
app, over the fake API of the app. That fake has limits for the chat, as
[Run it](../../app/README.md#run-it) says. Use this page for live events and
writes. Use the app to open the copy of a sent attached file in the file
tab.

## Options

The address chooses the state. The first value of each option is the default:

| Option | Values |
| --- | --- |
| `scenario` | `history`, `running`, `steer`, `interrupted`, `failed`, `queued`, `first-turn`, `loss` (left-out output and files, lost events, and a lost turn end), `wake-finished`, `wake-failed`, `wake-stopped`, `wake-other-workspace`, `wake-during-turn` (the wakes of a watch, as the mockups draw them at `app/chat/wakes`), `wake-waiting`, `wake-waiting-two`, `wake-waiting-during-turn` (the watches that wait before the wake, as the mockups draw them at `app/chat/wakes/waiting`) |
| `workspace` | `existing`, `new` (Untitled until its title comes, and it starts) |
| `state` | `ready`, `working`, `input` (needs input), `unread`, `starting`, `stopped`, `error`, `archived` |
| `role` | `admin`, `member` |
| `login` | `on`, `off` |
| `starter` | `on`, `off` (the login of each starter is not available), `private` (each starter keeps the login for their own messages), `none` (older records that name no starter), `linked` (the reader's message opened a linked session, whose turn waits) |
| `replay` | `stored`, `live` (the recorded chat arrives event by event) |
| `viewport` | `desktop`, `mobile` |
| `scheme` | `dark`, `light` |
| `clock` | `running`, `frozen` |
| `mac` | `none`, `waiting`, `longer`, `several`, `many` (four requests, the first a long script), `running`, `denied`, `done`, `exit-code`, `cut`, `timed-out`, `failed`, `unavailable`, `literal` (a two-line command and a U+00A0 command, also saved) |
| `app` | `browser`, `mac` (the Mac app on the Mac that got the requests) |
| `change` | `done`, `done-not-saved`, `failed` (what the page's Mac does with a change of its settings) |
| `page` | `chat`, `this-mac` (the This Mac section of the account) |
| `files` | `listed`, `unread` (each end of a turn of the chat says that the cloud computer could not read its changed files) |
| `speed` | `none` (no fast mode), `fast` (each end of a turn of the chat ends a fast turn at fast speed, which shows nothing new), `limit` (each end says "Standard speed · Fast limit reached"), `older` (each end says "Standard speed · Older cloud computer software"), `other` (each end gives a cause that the app does not name, so it says "Standard speed" alone) |
| `answer` | `text`, `tables` (each scripted turn answers with three tables: the resources of the machine, bundle sizes with a short row, and a wide table of test runs), `headings` (each scripted turn writes its plan under a heading, and answers with a review under headings at levels 2 to 4), `prose` (each scripted turn answers with quotes, a rule, emphasis, strikethrough, line breaks, and a bold label whose pair comes in the next part, and its plan holds a quote, a rule, strikethrough, and a line break), `long` (each scripted turn answers with about 100 KiB of Markdown in one part, then ten short parts), `tasks` (each scripted turn writes a plan of two open tasks, and answers with two done tasks and an open task with a note under it), `pictures` (each scripted turn writes a plan with a screenshot, and answers with two screenshots side by side, a link and an image that stay links, and an image in a table cell) |
| `skills` | `listed` (Claude has the skills of the mockups, and Codex has two of them and one of its own), `loading` (no report yet), `unavailable`, `none` (a repository without skills) |

## What the page does

The desktop page keeps the mockup's columns, so the chat column is 718 px wide
in a 1440 px window. The buttons of the page make the sandbox ready, stop it,
fail its start, archive the workspace, write the title of a workspace with no name, drop the
connection, resend the last event, send two parts out of order, and connect
the Mac again under a new pairing, whose next read the page then makes. Writes of the page change the fake's state:
new sessions, rename, close, reopen, messages, steer, Stop, Try again, model
changes, uploads, Resume, the view, and Explain, whose new session takes the
anchor of the selection and a prompt that the page writes. As in the Worker, Try again sends the
message that the session record names again, as a new message. It refuses
each other message with 409. Each accepted message sets that record's
`retryMessageId` to null. Send and Try again in a session whose starter's
login is not available, or private, open a linked session, as the Worker
does. The account of the page names no default login, and its session
records name no login, as an older reply of the Worker does. So the
composer follows the own logins of the reader, as
[Sessions, logins, and drafts](../sessions.md) says. `npm run dev` shows
the sessions on the org login, with the options of
[the development fake](../../app/dev-fake.md). The page
sends as the member of the `role` option, who also starts each new
session. A model change opens its session under the ID that
the chat chose. Stop and the close of a running tab
record the member of the `role` option as the one who pressed Stop. They
also drop the watches of the session that wait, as the Worker does, so
their waiting lines go away. Stop the sandbox ends a running turn with no
Stop request, so the watches still wait. With `app=mac`, the
page's Mac acts on each answer: Deny ends the request, and the other choices
run the command and keep the choice. The bar of a grant shows above the
header while it runs. Keep until I stop in the bar of the 15 minutes turns
them into a grant until Stop. The Mac refuses a change of an older pairing, as
the Worker does.

Uploads go in parts through `dev-uploads.ts`, with the store and the checks
of the app's fake, and keep their bytes in memory. While the sandbox runs, an accepted
message gets copies of its files at their returned paths, before the page
shows it as sent. A queued message gets them when the sandbox becomes
ready, such as after Resume, before the agent gets it. The page uses the
copy store of the app's fake, with its own copies. So its reads follow the
rules of [The development fake](../../app/dev-fake.md). All files and
Changes do not list the copies.

The transcript route gives concise and full Markdown from the fake's stored
and live events, also for a tab that never showed and for an archived
workspace. `dev-transcript.ts` uses the same shared `SessionMarkdown` as
the Worker. It reads the real fixture records and command results rather
than a canned transcript. `dev-stream.ts` exposes the current event snapshot.

Each turn of the page's scripted agent writes its answer in parts, about
0.4 seconds apart, and sends the whole answer with the last part. With
`answer=tables`, each part is one line of the answer, and one row comes in
two parts. So each header row shows as text until its separator row comes,
and the table then grows one row at a time. With `answer=headings`, each
part is one line too. The plan of each turn then starts with a heading,
so its message line in the folded work shows the heading. With
`answer=prose`, each part is one line or one blank line too, and the plan
shows its quote, rule, and line break in the folded work. With
`answer=long`, each short part after the first is a live update of an
answer of about 100 KiB. With `answer=tasks`, each part is one line or one
blank line, and the folded work shows the boxes of the plan in its
message line, as `app/chat/lists/tasks-work` of the mockups does. With
`answer=code`, the plan and the answer hold a Rust code block, and the
answer also holds a code block without a label and inline code. With
`answer=pictures`, the plan holds a screenshot. So its closed message line
in the folded work shows the link, and the open line shows the picture.

Send parts out of order starts a short turn in the first open session.
The page sends the second part of its answer first, and the first part
1.5 seconds later. As in the Worker, the page stores both parts before it
sends either one. So the chat holds the second part, connects again, and
gets the first part from the stored history. The answer then reads "The
parts arrived out of order, and the chat kept their order." The late copy
of the first part changes nothing, so each part shows once.

The names follow the backend. A new workspace and each new session have no
name, and show "Untitled". The page fills a name only while it is empty,
and never in an archived workspace, so a name that the reader gave stays.

With `workspace=new`, the workspace and its first session start with no
name. The create of the workspace accepted its first message before the
page loaded. About a second after the page loads, the page writes the
title "Saved carts", whether or not the sandbox is ready. A message whose
text is empty or holds only the mentions of its own attached files has no
own words. After a first message with no own words, the next accepted
message with own words gives the same title, about a second later. The
workspace and its first session take the title.

Each other session takes the first line of its first message with own words
as its title. The rule is `sessionTitleFrom` in
`src/shared/session-title.ts`, which the Worker uses too. That rule first
leaves out each mention of an attached image. It puts the original name of
each other attached file in place of its mention.

## Key code

The [Key code of the chat](../README.md#key-code) names the files of this
folder.
