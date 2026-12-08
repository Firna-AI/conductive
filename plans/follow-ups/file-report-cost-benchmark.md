# No repeatable cost check for file reports

- **Severity:** Medium. **Effort:** Medium. **Confidence:** High. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-11-28, from branch `calummoore/truncation-question-lbd6`, the wider fix B of review finding 2.
- **Location:** `worker/chat/adapter-runtime.test-support.ts` and `worker/chat/runner-limits.test-support.ts`, the harnesses that a benchmark would use.
- **Reason:** A reusable benchmark serves later changes to report delivery, not only the limit change of this branch.

- **Terms:**
  - **Changes report:** the list of changed files that the runner in each sandbox sends to the workspace Durable Object, in parts of at most 262,144 bytes.
  - **Workspace Durable Object:** the Worker object of one workspace. It stores each report, adds it to the history, and sends it to each open browser tab.
  - **Adapter runtime:** the test harness `createAdapterRuntime` that runs the Worker in `workerd` with real sockets and SQLite storage.
- **Background:**
  - The limit of the changes report changed twice: to 1,000 files on 20 November 2026 and to 2,000 files on 26 November 2026. Each change measured the cost of one report by hand, with a script that lived only in the `.context/` folder of its workspace.
  - The script of the first change was lost, so the second change could compare only ratios, not its own figures with the earlier ones.
  - The second measurement used the adapter runtime with one runner socket and two browser tabs. It sent reports that each change one row, as one agent edit does. It read the CPU time of the `workerd` processes from `/proc/<pid>/stat`. It counted the storage keys that each report puts with the native harness `createRunnerLimitsFixture` and its `snapshot().writes`.
  - Its results: at 1,000 files, about 21 to 32 ms of CPU and 19 storage keys for each report. At 2,000 files, about 55 ms of CPU, two parts, 310 KB to each tab, and 29 storage keys.
  - The native harness copies messages more often than production and does not log deletes, so its key counts are a lower bound.
- **Problem:** No script in the repository measures the cost of a file report. Each change to report delivery must build its measurement again, and its figures do not compare with earlier ones.
- **Impact if no action:** A later change, such as the activation of changes deltas or a new limit, can raise the cost of each edit with no figure to compare against.
- **Root question:** How does a change to file report delivery compare its cost with the earlier figures?
- **Options:**
  - **A.** Record the method and the figures in `worker/files/README.md`, and keep measuring by hand. Effort: Small.
  - **B.** Add an opt-in benchmark script outside the test tree and the gate. It runs the adapter runtime with two tabs, sends reports of a given count and path length, and prints the CPU time, the parts, the bytes to each tab, and the storage keys. Effort: Medium.
  - **C.** Measure in a staging deployment with its runtime metrics. No staging Worker exists, and it needs credentials. Effort: Large.
- **Left out:** A gate test with cost limits. It adds a new gate, and timing in the gate flakes under load.
- **Wider fix:** B. Every later change then runs one command and compares the same figures.
- **Previous examples:** Commit `d0801ded8` measured the first limit by hand. The second limit change measured again by hand, with a new script.
- **Recommendation:** B. It keeps the method and the figures together for each later change, at no cost to the gate.
- **Action:** fix after merge, apply B, because the benchmark serves later changes to report delivery and adds new files outside this branch's purpose.
