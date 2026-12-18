# Check services after the production deploy

- **Severity:** Medium. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Post-merge task.
- **Added:** 2026-11-21, from the services change on `calummoore/run-dev-servers-as-services-55oo`.
- **Location:** `crates/cnd-services/`, `crates/cnd-tools/`, `crates/cnd-runner/`, `worker/services/`, and `src/previews/`.
- **Reason:** This check needs the merged services release in production.

- **Terms:**
  - **Service:** A named process in its own systemd unit, outside agent turns and the runner unit.
  - **Generation:** The identity of one run of a service.
- **Background:** Cal approved services outside turns on 20 November 2026. He approved the first-release profile on the same date. Services never count as activity. A cold stop ends them and discards their runtime definitions and logs, and the resume after it starts none. On E2B and Instabox, the idle stop and the backstop of the provider are memory stops that keep every program, each service included. Instabox decision 3 C of 4 December 2026 and instabox decision 6 A of 7 December 2026 chose them, as `docs/protocol/stop-and-resume.md` says.
- **Task:** In an isolated production test workspace, check the deployed CLI, MCP calls, Worker routes, and Preview controls together.
  - Record the app, Worker, and sandbox software versions.
  - Start a small HTTP marker through `conductive services start`. Start a no-port marker through MCP.
  - Check names, program and folder labels, state, time, ports, and originating session or Local command in Preview.
  - Open the HTTP preview. Keep both services reachable on desktop and after the phone's "+" action.
  - Read and reload each log. Check plain text, empty output, and omission when applicable.
  - Confirm Stop and direct Restart. Check an ended service too. Closing a preview must stop no process.
  - End every agent turn. Confirm that both services remain usable without a held turn.
  - In this isolated workspace only, check service survival through a guarded runner restart or a normal software update. Record unchanged service identities and continuous output. Never cut an active turn.
  - Observe a cold stop: the real idle stop without new input on a Boat workspace, or Restart on any workspace. Resume and check that no service, definition, runtime log, or listening port returns.
  - On a workspace on E2B or Instabox, observe the real idle stop without new input. Resume and check that each service still runs with the same identity and its log.
  - Check an older runner's ordinary Preview through the supported compatibility path. Do not roll back the production Worker for this check.
  - Stop or discard every probe. Restore any local test configuration and archive the test workspace.
- **Impact if no action:** Local and CI checks do not prove that the deployed app, Worker, and sandbox release work together.
- **Needs:** The services pull request merged and deployed, a sandbox software release that includes services, and a production test workspace. For the memory stop step, the change that adds Instabox deployed, and a test org on `e2b` or `instabox`, which only test orgs use. The tester needs workspace read and control access.
- **Related:** `plans/follow-ups/e2b-memory-stop-live-check.md` checks the memory stop on E2B, and `plans/follow-ups/restore-kept-services-after-resume.md` decides what a resume after a cold stop restores. Both build on the facts that this check records. `plans/follow-ups/instabox-production-rollout.md`, the same check: its step 5 runs the same idle stop and resume on an Instabox test workspace. `plans/follow-ups/end-the-runner-protocol-2-route.md` decides when the Worker stops accepting runner protocol version 2. This check reads the preview of an older runner, so run it before that end.
- **Done when:** The check records the versions, observations, failures, and cleanup. Each defect has its own follow-up or fix branch. No probe remains running.

[Services](../../docs/protocol/services.md),
[service calls](../../docs/protocol/service-calls.md),
[services in the app](../../docs/protocol/services-in-the-app.md), and
[service reports](../../docs/protocol/service-reports.md) own the contract.
The check changes no idle rule, turn limit, restoration policy, memory
policy, or production rollout setting.
