# Old runner connects before it ends turns

- **Severity:** Medium. **Likelihood:** Rare. **Effort:** Medium. **Confidence:** High. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-12-08, from branch `calummoore/instabox-sandbox-provider-2bkv`, the live check of the memory stop in the plan `plans/instabox-sandbox-provider.md`.
- **Location:** `crates/cnd-runner/src/runtime.rs:151`, `worker/chat/runner-channel.ts:107`, `docs/protocol/stop-and-resume.md:105`
- **Reason:** It happens only when a backstop pause of the provider lands in a turn, and only test orgs run on the providers that keep memory.

- **Terms:**
  - **Memory resume:** the start after a stop that kept the memory of the sandbox, on E2B and Instabox. Every program runs on, also the agent runner.
  - **Backstop pause:** the provider's own stop timer, which the app sets to its stop time plus 60 seconds (`AUTO_STOP_MARGIN_SECONDS` in `worker/lifecycle/idle-stop.ts:9`). It keeps memory, and unlike the app's idle stop, it can land in a turn.
  - **Ready phase:** the step of a memory resume where the Worker runs `sudo -n -- timeout 60 conductive runner memory-resume` (`RUNNER_MEMORY_RESUME_COMMAND` in `worker/lifecycle/memory-resume.ts:27`). That command makes the runner end its live turns, read its settings again in place, and connect again.
- **Background:** Instabox decision 14 B, which Cal chose on 7 December 2026, says that at a memory resume, the runner ends each turn that the app ended before it connects again. The Worker closes the runner socket at each stop. The runner ends its turns only when the ready phase runs `memory-resume`.
- **Problem:** A live check on Instabox on 8 December 2026 measured the guest clock after a resume. The old runner sent its hello at 2.8 s, by its own reconnect loop and with its old settings. The ready phase started after 9.5 s, and the new runner sent its hello at 15.0 s. So a turn that the app ended can go on for 12 to 15 seconds after the resume.
- **Impact if no action:** After a backstop pause during a turn, the agent of that ended turn can change files or run commands for up to about 15 seconds, with no turn in the chat.
- **Root question:** How does the agent of a turn that the app ended stop before the runner works with the app again after a memory resume?
- **Options:**
  - **A.** Change the protocol words to match the code, and accept a window of about 15 seconds. This changes instabox decision 14 B of 7 December 2026, so the user must choose it. Effort: Small.
  - **B.** The runner detects a machine resume itself, for example by a jump of the wall clock against its monotonic clock, and ends each live turn before it connects again. The clock lives in `crates/cnd-runner/src/clock.rs`, and the end of the turns at a memory resume in `crates/cnd-cli/src/resume_command.rs`. A live check of the guest clocks comes first. Effort: Medium.
  - **C.** The Worker refuses the runner's hello until the ready phase ends. The agent still goes on in the machine. Effort: Medium.
  - **D.** The Worker stops each ended turn when the old runner connects again. The agent stops about 3 seconds after the resume. Effort: Medium.
- **Left out:** A pause of the agent programs before the stop, because the provider makes a backstop pause with no call to the app first.
- **Wider fix:** B, because it acts at the source for every kind of pause.
- **Previous examples:** None found.
- **Related:** `plans/follow-ups/e2b-memory-stop-live-check.md`: the same memory resume on E2B. Its live check can measure the guest clocks of option B on E2B too.
- **Recommendation:** B. It is the only option that keeps instabox decision 14 B of 7 December 2026: the runner ends each ended turn before it connects again. If the clock check finds no reliable signal, this item becomes a choice between A and D for the user.
- **Action:** fix after merge, apply B, because only test orgs run on the providers that keep memory, and the window is rare and short.
- **Done when:** At a memory resume, the runner ends each turn that the app ended before it connects again, and the status line of [Stop and resume](../../docs/protocol/stop-and-resume.md) is gone.
