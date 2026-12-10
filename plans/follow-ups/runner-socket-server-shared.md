# Two socket servers repeat the same steps

- **Severity:** Low. **Effort:** Medium. **Confidence:** High. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-12-09, from branch `calummoore/instabox-sandbox-provider-2bkv`, the check of finding 202 of round 1 of its review, and finding 372 of round 2.
- **Location:** `crates/cnd-cli/src/runner_reload/server.rs:55-121`, `crates/cnd-cli/src/runner_reload/client.rs:14-38`, `crates/cnd-services/src/socket/server.rs:37-76`, `crates/cnd-services/src/socket/client.rs:29-46`
- **Reason:** The branch does not change `crates/cnd-services`, and the shared helper changes the services socket that every service call uses.

- **Terms:**
  - **Runner control socket:** The local socket of the runner at a memory resume. `conductive runner memory-resume` calls it to make the runner end its turns and read its settings again in place.
  - **Services socket:** The local socket of the service manager, normally `/run/conductive/services/control.sock`. The agent tools call it to start, list, control, and read services.
- **Background:** Both servers make a private folder, check for a live server on the path, remove a stale file, bind, set mode 0600, accept each connection, and remove the file at shutdown. The runner control socket also caps each request line at `REQUEST_LIMIT`, 4,096 bytes, in `runner_reload/messages.rs`. Its client stops each call after `CALL_LIMIT`, 5 seconds. The tests in `crates/cnd-cli/tests/runner_reload_tests.rs` cover the stale file and these guards of the runner control socket.
- **Problem:** The same steps live in two places, and only the runner control socket has tests of the stale file. The services socket reads each request line with `read_line` and no size cap. Its client `UnixClient::call` reads the reply with no time limit, so a server that never answers holds the call open.
- **Impact if no action:** A fix in one server can miss the other. A local caller can make the services socket buffer a line of any size. A stuck service manager stops each agent tool call that waits on it.
- **Root question:** How do both socket servers and their clients share one tested set of steps and guards?
- **Options:**
  - **B.** Move the steps into one helper that both servers call, with the size cap, and one client call with the time limit. Test the helper once. Cost: the change reaches `crates/cnd-services`, which every service call of the agent tools uses, so a fault there stops each service call. Effort: Medium.
- **Left out:**
  - The direct fix of the review, more tests of the runner control socket alone. The branch applied it. This item keeps the letter B that the review gave its wider fix.
  - Tests of the socket modes in each server, because they have no visible effect: the start command already makes `/run/conductive` private, with `sudo -n install -d -m 700 -o user -g user /run/conductive` in `worker/lifecycle/image-software.ts:158`.
  - A copy of the two guards into the services socket, because it keeps two copies of the steps.
- **Wider fix:** B, because one helper leaves no second copy of the steps and the guards.
- **Previous examples:** `crates/cnd-cli/src/runner_reload/server.rs`, which copied the steps of `crates/cnd-services/src/socket/server.rs`, with its tests in `crates/cnd-cli/tests/runner_reload_tests.rs`.
- **Recommendation:** B. It removes the copy and gives the services socket the same guards.
- **Action:** fix after merge, apply B, because it reaches a crate outside the branch.
