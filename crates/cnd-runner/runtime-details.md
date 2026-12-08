# cnd-runner: runtime details

This page belongs to the [cnd-runner README](README.md). It describes the
idle release swap, the repository move, the Git reads, the file server,
the org skills copy, the file and port reports, the watches, and the
services path of the runner. The README gives the
[Key Code](README.md#key-code) of each part.

While connected, the runtime checks the injected release store every minute.
`CommandHandler::busy` covers active turns, background waits, queued and executing
mailbox work, accepted turns without saved ends, and report requests.
Two minutes of observed idle time permit a swap only when a newer complete
release exists and the running release is confirmed. The clock supplies
monotonic time for that interval. A command or a busy check resets it.
The runtime closes the link, shuts down its handlers, and persists before
returning `RunExit::Swap`. The caller owns activation and process replacement.

A runner whose hello names `repositoryFolder` accepts `repository.move`.
`RepositoryFolders` accepts only a folder of a `CONDUCTIVE_REPOSITORY_<NAME>_DIR`
variable that holds `.git`. It refuses any other folder with a
`repository.move.refused` reply, and the runner keeps its folder. A move to
the current folder changes nothing. A good move waits until
`CommandHandler::working` reports no agent work. It checks again each
second, and report work does not delay it. The runtime then ends the round as
`RunExit::Relocate`, in the same order as a swap. The caller points the
configuration at the new folder and branches and starts a new round in the
same process. Agent processes keep running. The new round prepares the
context folder, sends a full file report, and names the new folder in hello.
The stream and the file revisions stay, so the Worker reads the first report
of the new folder as a full replacement. A later restart or swap reads the
start variables again, so the Worker sends the move again after that hello.

The repository runs Git child processes with literal paths and cancellation.
Comparisons preserve the real index and object store. Reads check the opened
descriptor, reject escaped paths and Git metadata, and preserve binary bytes.
Diffs use Git representations, including filters, link text, and submodules.
Snapshot scans check up to 16 files at once before Git comparisons.
They reuse in-memory hashes when device, inode, size, modification time, and
change time match on the opened file. The change time must be at least two
seconds before the scan that stored the hash. Completed scans drop missing
and unreadable files from the cache. Private indexes discard restored stat data.
Comparisons refresh from file contents after the snapshot reads. Checkpoints,
including submodule checkpoints, skip the refresh because
`update-index --info-only` stores fresh stat data.
A full scan completes before `runner.ready` on each connection.

The CLI starts the repository file server on `127.0.0.1:7683`. A failed
bind warns and leaves the runner available without that capability.
The hello carries `fileServer: true` while the server listens.
The [file server protocol](../../docs/protocol/file-server.md) defines its
private request headers, file access, indexes, types, cache dates, and byte ranges.
The server shares descriptor checks with file reads. It streams files
without the file-tab size limit and refuses dot files and links to dot files.
It reads the runner's current repository folder once for each request, so a
repository move points it at the new folder with no new bind.
HTML, CSS, and SVG replies rewrite local `file:` addresses whose paths start
with the request's repository folder or a system font folder. They add the
preview origin that the Worker sends before the absolute file path.
Without an accepted preview origin, the replies keep all `file:` addresses.
These replies carry no length and serve no byte ranges.
A path that the repository refuses or lacks can still serve a repository file
by its absolute path, or a font under `/usr/share/fonts` or `/usr/local/share/fonts`.
HTML replies link the generated `/__conductive/system-fonts.css` stylesheet
of those fonts, except the pages that
[the font stylesheet link](../../docs/protocol/file-server-fonts.md#the-font-stylesheet-link)
names. The protocol sections on
[local file addresses](../../docs/protocol/file-server.md#local-file-addresses),
[system fonts](../../docs/protocol/file-server-fonts.md#system-fonts), and
[changed replies](../../docs/protocol/file-server.md#changed-replies) give the rules.

The skills schedule runs its first copy without blocking startup and checks
every five minutes. It retains the last complete copy across failed fetches
and resumes. A removed or replaced selection deletes the old repository.
Git runs with a clean environment, no credential helper, and a thirty-second
time limit. The export replaces the whole tree, including an empty tree.
Before publication, it removes links that escape the copy or point nowhere.
Each helper leases the current folder until it closes. The background job
reclaims unleased retired copies. At startup it also removes crash staging
and abandoned helper views, and prunes unreachable Git objects.
The helper owns skill folder selection and the safe agent view.
Failures warn and stop no start or turn. An unborn repository gives no
skills and warns only when its state changes.
Configuration reads the configured and trusted repository names and
`CONDUCTIVE_SKILLS_RULES_FILE` once at service start. A missing, invalid,
or different trusted name means untrusted. A valid configured name sends
`HelperOptions.org_skills` to each agent start. It carries the repository
names, the optional rules path, and the leased folder when one exists.
The trust policy applies before the first copy completes. The helper reads
the rules file when both the path and the copy are available.

File reports keep separate tree and changes histories. The reporter selects
bounded lists from complete scans and keeps the last emitted tree for delta
comparisons. When the welcome accepts changes deltas, it also keeps the
filtered changes rows of that connection for comparison. Each connect
sends full reports, and pending events keep their saved payload on replay.
Filtering runs after selection and before byte checks. Multipart reports
keep whole entries and independent revisions. Report repair saves the
answer and request receipt together. Retained reports select the newest
pending state under the store lock.

Port scans inspect Linux socket tables and process metadata. They never read
process environments. Reports require two successful scans for additions and
removals. Complete labels stay cached for each socket identity.
A separate SDK helper reads Claude skill folders and the Codex app-server
list, with folder fallback. It also lists the org skills of the current
copy, which the scanner leases for each scan. The engine and the scanner
share one `SkillsCopy`, and each new copy signals one more skills scan. Rust filters whole skill sources, applies name,
count, and byte limits, and saves the report and refresh receipt together.
The store retains the latest skill metadata without private paths.
Skill reads use the requested agent's latest scan. For an org skill, the
scanner leases the current copy until the helper finishes the read. The
runner filters the text and sends the result outside the numbered outbox.

Native watches debounce file and skill events by 100 ms. One file scan can
run while one watch refresh waits. Later watch refreshes share that waiting
scan. Requests with command IDs keep their own scans. At shutdown, the
watcher stops waiting for refreshes. The file reporter cancels its active
capture and skips waiting scans. A canceled capture saves no report or
receipt. Restore polling reopens the live repository path once. Port scans
run on an independent two-second timer.

[Services](../../docs/protocol/services.md) run outside every turn.
The executable composes one [native manager](../cnd-services/README.md)
for local calls. Its independent units own execution and logs as `user`.
The service scanner adds cgroup ownership to this crate's existing port rows.
Service lookup failures or a busy native manager preserve ordinary port reports.
The executable also supplies `ServiceEffects` for the independent Worker path.
Only a hello and welcome that both enable services carry its private parts.
Each accepted connection gets a persisted higher snapshot revision, including empty catalogues.
Connection-scoped service jobs never enter ordinary busy, turn, or idle-update accounting.
Disconnect, relocation, and updates cancel those jobs without stopping service units.
