# Check the runner heartbeat on production

- **Severity:** Medium. **Effort:** Small. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Post-merge task.
- **Added:** 2026-12-01, from branch `calummoore/runner-reconnect-after-a-stalled-morv`, the post-merge task of its plan.
- **Location:** `crates/cnd-runner/src/runtime/heartbeat.rs:39` (`wait_for_silence`, the silence limit and the Ping tasks), `crates/cnd-runner/src/socket.rs:120` (the Ping frame), `crates/cnd-runner/src/clock.rs:31-37` (the values), `worker/native-sockets.ts:93` (`acceptWebSocket` of the runner socket), and `worker/chat/runner-diagnostics.ts:29` (the runner connection warnings).
- **Reason:** The check needs a released runner with the heartbeat in a live cloud computer, and the production Cloudflare runtime.

- **Terms:**
  - **Runner:** the program `conductive runner` in each cloud computer. It keeps one WebSocket to the Durable Object of its workspace.
  - **Heartbeat:** the runner sends a WebSocket protocol Ping every 30 seconds. It closes a connection that receives no frame for 90 seconds while no send of the runner waits and no local work of the runner, such as a state save, holds its reads. It then connects again.
  - **Runner connection warnings:** the Worker log lines of the kinds `runner_connected` and `runner_disconnected`. `worker/chat/runner-warnings.md` lists them with their fields, among them `workspaceId` and `connectionId`.
- **Background:**
  - The Durable Object accepts the runner socket with the hibernation API, `acceptWebSocket` in `worker/native-sockets.ts:93`. No Worker code handles a Ping.
  - The Cloudflare page "Use WebSockets", section "Automatic ping/pong handling" (in `cloudflare/cloudflare-docs` at commit `1ed633c3`, file `src/content/docs/durable-objects/best-practices/websockets.mdx`), says that the runtime answers each incoming Ping frame with a Pong. The answer does not wake the object and does not call `webSocketMessage`.
  - The runner relies on that answer, so the Worker has no code for it.
  - The runner tests use an in-memory endpoint that answers each Ping as that page says. Worker tests run the local Cloudflare runtime through Miniflare (`worker/lifecycle/real-runtime-test-support.ts`), but no test sends a Ping on the runner socket, and no test runs the production runtime.
  - Any frame that the runner receives resets its silence limit. So the check needs a workspace where the Pong is the only frame: no running turn, no file changes, and no open terminal or preview. An open terminal or preview also keeps the workspace object awake.
  - The Worker writes `runner_connected` after the first accepted hello of a connection, and `runner_disconnected` when the connection ends. A connection that stays open writes neither. A wake of the workspace object that restores its saved runner connection writes no `runner_connected` either. An end that the Worker does not see, such as at a Worker restart, gets no `runner_disconnected`. "Connections" in `docs/protocol/runner-warnings.md` gives these rules.
  - Each deploy from `main` publishes a release `0.0.<commit count of main>` (`.github/workflows/deploy.yml:150`). The sandbox downloads a newer release within 10 minutes, by the timer `image/conductive-update-check.timer`. The runner checks its local release store every minute (`crates/cnd-runner/src/clock.rs:42-45`) and installs a downloaded release after 2 idle minutes. So an idle workspace runs a new release about 13 minutes after its deploy. That install closes the runner connection, as "Installs at idle" in `docs/protocol/sandbox-software.md` says.
  - A deploy also restarts each workspace object and drops each socket, also some minutes after the deploy, as `docs/automatic-deploys.md` says.
- **Task:**
  1. Find the first release that holds the merge of the heartbeat change: its version is `0.0.` and the commit count of `main` at the merge commit, `git rev-list --count <merge commit>`.
  2. Pick a running workspace with no running turn, no process that writes into its repository, and no open terminal or preview. Take its workspace ID from its link in the app, `/workspaces/<workspace ID>`.
  3. Confirm its release: open a terminal of the workspace, run `readlink /opt/conductive/current` or `conductive --version`, and check that the version is at least the release of step 1. Then close the terminal. Start the check at least 20 minutes after the last deploy, so that the install at idle of that deploy has ended.
  4. In Workers Logs of the Cloudflare dashboard, filter on that `workspaceId` and on `kind = runner_connected` or `kind = runner_disconnected`, as `docs/deployment.md` says.
  5. Take the latest `runner_connected` before the end of step 3, and note its `connectionId`. Wait 10 minutes with the workspace idle. Check that the log shows no `runner_disconnected` with that `connectionId` and no new `runner_connected` for the workspace in those 10 minutes.
  6. When a deploy happens during those 10 minutes, wait 20 minutes after it and start again at step 5.
  7. When a `runner_disconnected` comes about 90 seconds after the start of the connection or after the last frame, and the runner journal (`sudo journalctl -u conductive-runner.service`) shows "The runner connection was silent for too long.", the Pong does not reach the runner. Record the release, the workspace ID, the warnings, and the journal line in a new follow-up item.
- **Impact if no action:** If the production runtime did not answer Pings, each idle runner would reconnect about every 90 seconds. Each connection then runs a full file scan, and no install at idle starts, because it needs 2 idle minutes on one connection.
- **Needs:** The merged change, a release that holds it, a running workspace, and read access to Workers Logs.
- **Done when:** The Worker log of one idle workspace on a release with the heartbeat shows no `runner_disconnected` and no new `runner_connected` for 10 minutes, as step 5 says. Or, when the connection closes after about 90 seconds, a new follow-up item records the failure as step 7 says. Either result ends this item.
- **Related:**
  - `plans/follow-ups/runner-connection-rules-in-protocol-docs.md` asks where the protocol docs state the duty of the Worker side to answer each Ping, which this task checks on production.
  - `plans/follow-ups/runner-liveness-after-provider-stop.md` relies on the Cloudflare runtime answering the runner's Pings without telling the workspace object.
  - `plans/follow-ups/runner-socket-reads-during-local-work.md` would let the runner read each Pong also during slow local work.
  - `plans/follow-ups/verify-deployed-hibernation-compatibility.md` checks the same hibernatable runner socket of `worker/native-sockets.ts` on the deployment. One visit can do both checks.
  - `plans/follow-ups/measure-deployed-durable-object-idle-usage.md` measures the idle use of workspace objects. Each idle runner now sends a Ping every 30 seconds, so that measurement changes if a Ping wakes the object.
