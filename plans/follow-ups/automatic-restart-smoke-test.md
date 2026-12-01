# Check the automatic restart on a live workspace

- **Severity:** Medium. **Effort:** Small. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Post-merge task.
- **Added:** 2026-11-21, from branch `calummoore/no-response-issue-l1pn`. Updated 2026-12-01, from branch `calummoore/restart-recover-a-sent-turn-the-runner-3puk`, with the check of a turn that the runner never started.
- **Location:** `worker/lifecycle/automatic-restart.ts`, `worker/lifecycle/workspace-alarm.ts`, `worker/chat/chat-records.ts` (`oldestWaitingMessageAt`), `worker/chat/workspace-stop.ts` (the kept turn), `worker/chat/turn-completion.ts` (the move of its later messages), `docs/protocol/restart-the-software.md` (section "Automatic restart").
- **Reason:** The check needs the deployed Worker and a running cloud computer.

**Terms**

- **Automatic restart:** the Worker restarts the runner, the preview relay, and the terminal service of a running sandbox by itself when a message waits for the runner, the runner has been away for at least 3 minutes, and the oldest waiting message has waited for at least 1 minute. `docs/protocol/restart-the-software.md`, section "Automatic restart", holds the rules (Cal's decision of 20 November 2026). A message also waits after the Worker sent the turn that it starts, until the runner starts that turn (Cal's decision of 1 December 2026).
- **Kept turn:** a running turn whose start the runner never confirmed. The automatic restart keeps it open and sends it again, with its later messages, when the runner is ready.

**Background**

Before this change, a runner that stayed away from a running sandbox left each new message waiting with no end. The Workspace object only read the provider state every 5 seconds. The change records the disconnect time and adds the automatic restart to the object alarm. Worker tests cover the conditions, the submission record, the fresh `runner.ready` rule, recovery during the access checks, and the 3-minute limit, with fake providers. No test ran the path on a live cloud computer.

On 30 November 2026, workspace #443 showed Working for 21 hours: the Worker had sent its first turn, the runner never got it, and the runner then stayed away. A change of 1 December 2026 lets the automatic restart cover such a turn. Worker tests cover it with fake runners, also a runner that had the turn, a Stop, a failed restart, a removed login, and a watch wake. No test ran it on a live cloud computer.

**Task**

After the deploy of this change:

1. In a test workspace, stop the runner on purpose with `sudo systemctl stop conductive-runner.service` from a terminal tab, or with a Boat command.
2. Send a message in a session.
3. Check that the header shows Starting about 3 minutes after the stop, and that the message gets a reply soon after.
4. Check the Worker logs for one `runner_connected` warning after the restart, and that no second automatic restart starts.
5. Repeat with a runner that cannot connect, for example with a firewall rule in the sandbox that rejects connections to the host of `CONDUCTIVE_MACHINE_ORIGIN`. A broken `CONDUCTIVE_RUNNER_URL` for the service has no effect, because `image/runner-start.sh:16` sets it again from `CONDUCTIVE_MACHINE_ORIGIN` at each start. Check that the workspace shows "The software didn't restart. Try again." 3 minutes after the restart began, and that Try again resumes it.
6. Repeat with a turn that the runner never starts. The automatic restart starts only after the runner connection closes, and a frozen runner keeps its connection open, because nothing checks that the connection is alive (`plans/follow-ups/runner-liveness-after-provider-stop.md` has the same cause). One way: freeze the runner with `sudo systemctl kill --signal=SIGSTOP conductive-runner.service` from a terminal tab, send a message, so that the Worker sends the turn on the open connection, and then close that connection, for example with `sudo ss -K` on the runner's socket to the host of `CONDUCTIVE_MACHINE_ORIGIN`. The frozen runner cannot connect again, so it stays away and never reads the turn. Check that the header shows Starting about 3 minutes after the connection closed, and that the message then gets its reply with no new send.

**Impact if no action**

A defect of the live path, such as a provider command that the alarm cannot send, would go unseen until a member message gets no reply again.

**Needs**

The deployed change, a test workspace, and a sandbox command route, such as a terminal tab or the read-write Boat key.

**Done when**

A stopped runner gets one automatic restart, the waiting message gets its reply, a turn that the runner never started gets its reply after the automatic restart, and a runner that cannot connect ends in the restart error state.
