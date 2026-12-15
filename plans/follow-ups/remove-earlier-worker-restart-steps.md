# Remove the Restart steps of the earlier Worker

- **Severity:** Low. **Effort:** Medium. **Confidence:** High. **Harder later:** No.
- **Kind:** Post-merge task.
- **Added:** 2026-12-09, from branch `calummoore/instabox-sandbox-provider-2bkv`, the wider fix of finding 346 of round 2 of its review.
- **Location:** `worker/lifecycle/software-restart.ts:20-28` (`RestartStep` and its comment) and `changeRestart` in the same file, `worker/workspace.ts:257-265` (`softwareRestart` of the workspace object), `worker/lifecycle/software-restart.test-support.ts:52-81` (the `softwareRestart` test helper, a property of the value that `readyWorkspace` returns), `worker/lifecycle/software-restart-terminal.test.ts`, `worker/lifecycle/restore-watch.test.ts:209-225`, `worker/lifecycle/automatic-restart.ts:141` (`refreshTerminal`), and the `refreshTerminal` stub in `worker/lifecycle/automatic-restart.test-support.ts`.
- **Reason:** The Worker that was live before the deploy of this branch still sends the steps `begin` and `terminal` to the workspace object until the deploy ends.

- **Terms:**
  - **Restart:** The control in the workspace header. Since instabox decision 10 A, which Cal chose on 8 December 2026, it stops the whole cloud computer cold and starts it again. Before it, Restart restarted only the app's software in a running cloud computer.
  - **Automatic restart:** The restart of the app's software that the Worker starts by itself when the runner stays away while a message waits. It refreshes the terminal service with `refreshTerminal`.
  - **Earlier Worker:** The Worker version that was live before a deploy. `migrations/README.md`, under "Keep the previous Worker working", says why it must keep working during the deploy.
- **Background:**
  - The Restart route of the new Worker sends only the steps `computer` and `fail` to `softwareRestart` of the workspace object.
  - The Restart route of the earlier Worker sent the step `begin`, then a step `{ terminal }` for each terminal refresh. `changeRestart` maps `begin` to `restartingLifecycle`, and `softwareRestart` sends `{ terminal }` to `refreshTerminal`.
  - The workspace object keeps both steps only so that the earlier Worker works while the deploy runs. The comment of `RestartStep` says so.
  - The test helper `softwareRestart` copies the earlier Restart route: the step `begin`, the update check, the restart command, and the steps `{ terminal }`. `readyWorkspace` in `software-restart.test-support.ts` returns it. The tests of `software-restart-terminal.test.ts` that call `softwareRestart()`, and one test of `restore-watch.test.ts`, use it. The first test of `software-restart-terminal.test.ts` already runs the automatic restart through `automaticRestartFixture`.
  - The automatic restart refreshes the terminals in `automatic-restart.ts`. `automaticRestartFixture` in `automatic-restart.test-support.ts` runs it with the real `refreshTerminal`. Only the fixture that holds the restart access, `holdRestartAccess`, replaces `refreshTerminal` with a stub.
- **Task:**
  1. After the deploy of this branch to production ends, remove `begin` and `{ terminal }` from `RestartStep`, from `changeRestart`, and from `softwareRestart` of the workspace object.
  2. Move each test that calls `softwareRestart()` in `software-restart-terminal.test.ts` and `restore-watch.test.ts` onto `automaticRestartFixture`, which runs the real `refreshTerminal`.
  3. Delete the `softwareRestart` property of `readyWorkspace`. Keep `readyWorkspace` itself, because five test files import it: `restore-watch.test.ts`, `memory-stop.test.ts`, `memory-stop.test-support.ts`, `software-restart-terminal.test.ts`, and `computer-restart.test.ts`.
  4. Run `npm run test -- worker/lifecycle` and `npm run typecheck`.
- **Impact if no action:** The workspace object keeps two steps that no live Worker sends. Several tests keep testing a copy of a route that no longer exists, in place of the automatic restart that does run.
- **Needs:** The deploy of this branch to production, ended, so that no earlier Worker version still serves requests.
- **Related:** `plans/follow-ups/reconnect-cancels-waiting-restart.md` and `plans/follow-ups/restart-command-warnings-lost.md`: the same code in `worker/lifecycle/software-restart.ts`. No options conflict. Make the second change on top of the first.
- **Done when:** `RestartStep` holds only `computer` and `fail`, no test calls `softwareRestart()`, and the terminal refresh tests run the automatic restart with the real `refreshTerminal`.
