# E2B memory stop has no live check

- **Severity:** Medium. **Likelihood:** Rare. **Effort:** Medium. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Post-merge task.
- **Added:** 2026-12-08, from branch `calummoore/instabox-sandbox-provider-2bkv`, Milestone 9 of the Instabox provider plan.
- **Location:** `worker/sandbox/e2b/lifecycle.ts`, `worker/sandbox/e2b/allocation.ts`
- **Reason:** The org that built the change had no E2B key, so the live check could run only on Instabox.

- **Terms:**
  - **Memory stop:** an idle stop that keeps the running programs in memory, on the providers that can keep memory (instabox decisions 3 C and 6 A).
- **Background:** The E2B adapter pauses with `memory: true` at an idle stop, creates sandboxes with `autoPauseMemory: true` for the backstop, and asks for a memory resume only after a full pause. Builds and image saves keep `memory: false`. The code follows the E2B fields that the repository already used. A live check on Instabox on 8 December 2026 passed the whole memory stop, with the runner reload and the startup unit.
- **Task:** Build the E2B template once with `image/e2b/build-template.mjs` on the `e2b` account. The shared installers of `image/linux/` now enable each unit and start it only when systemd runs, through `enable-units.sh`, so the build must show that its ready command still passes. Then run the live check of `image/e2b/` on the `e2b` account with an idle memory stop and a memory resume. Check that programs keep their process IDs, that `conductive runner memory-resume` exits 0, that the startup unit does not run again, and that a cold boot after an Archive discards the memory. Measure the cost and the retention of a memory pause on E2B.
- **Impact if no action:** A test org on `e2b` can meet a memory stop that fails or costs more than planned.
- **Needs:** The E2B key of the `e2b` account, the deployed change, and a sandbox software release with `conductive runner memory-resume`.
- **Done when:** The template build passes, and the live check passes on `e2b`, and its log records the cost and the retention of a memory pause.
