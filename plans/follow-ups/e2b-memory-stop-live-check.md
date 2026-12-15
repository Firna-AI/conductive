# E2B memory stop has no live check

- **Severity:** Medium. **Likelihood:** Rare. **Effort:** Medium. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Post-merge task.
- **Added:** 2026-12-08, from branch `calummoore/instabox-sandbox-provider-2bkv`, the verification of the plan `plans/instabox-sandbox-provider.md`.
- **Location:** `worker/sandbox/e2b/lifecycle.ts:16-42` (the memory resume), `worker/sandbox/e2b/allocation.ts:71` and `:121-122` (the create and the backstop pause), `image/e2b/live-check.md:73` (the pause step without memory), the live check scripts in `image/e2b/live-*.ts`
- **Reason:** The org that built the change had no E2B key, so the live check could run only on Instabox.

- **Terms:**
  - **Memory stop:** A stop that keeps the running programs in memory, on the providers that can keep memory.
- **Background:** Instabox decision 3 C, which Cal chose on 4 December 2026, uses a memory stop on E2B and on Instabox. Instabox decision 6 A, which Cal chose on 7 December 2026, makes only the idle stop and the backstop of the provider memory stops. The E2B adapter pauses with `memory: true` at an idle stop, creates sandboxes with `autoPauseMemory: true` for the backstop, and asks for a memory resume only after a full pause. Builds and image saves keep `memory: false`. The code follows the E2B fields that the repository already used. A live check on Instabox on 8 December 2026 passed the whole memory stop, with the runner reload and the startup unit.
- **Task:** Build the E2B template once with `image/e2b/build-template.mjs` on the `e2b` account. The shared installers of `image/linux/` now enable each unit and start it only when systemd runs, through `enable-units.sh`, so the build must show that its ready command still passes. The E2B live check pauses and resumes only without memory today, at step 11 of `image/e2b/live-check.md`. Add memory steps to it, as `memoryPause`, `coldFromMemory`, and `discardMemory` of `image/instabox/live-check.md` do for Instabox. Then run `node image/live-check.mjs --provider=e2b` on the `e2b` account, with the inputs that `image/e2b/live-check.md` gives, with an idle memory stop and a memory resume. Check that programs keep their process IDs, that `conductive runner memory-resume` exits 0, that the startup unit does not run again, and that a cold boot after an Archive discards the memory. Measure the cost and the retention of a memory pause on E2B.
- **Impact if no action:** A test org on `e2b` can meet a memory stop that fails or costs more than planned.
- **Needs:** The E2B key of the `e2b` account, the deployed change, and a sandbox software release with `conductive runner memory-resume`.
- **Related:**
  - `plans/follow-ups/e2b-production-account.md`, a shared question. Its fifth step asks E2B for the cost and the retention of a memory pause, which this task measures.
  - `plans/follow-ups/runner-reconnects-before-ending-turns.md`, the same memory resume. Its live clock check on E2B can run in the same session.
  - `plans/follow-ups/services-production-smoke.md`, the same memory stop. Its step on E2B checks that services survive the idle stop.
- **Done when:** The template build passes, the E2B live check has memory steps, the live check passes on `e2b`, and its log records the cost and the retention of a memory pause.
