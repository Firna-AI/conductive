# Changes limit costs twice the CPU of 1,000

- **Severity:** Medium. **Effort:** Small. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Needs decision.
- **Added:** 2026-11-28, from branch `calummoore/truncation-question-lbd6`, item 3 of its final report, after review finding 2.
- **Location:** `crates/cnd-runner-interface/src/file_changes.rs:130` and `src/shared/files.ts:45`, the constant `FILE_CHANGES_REPORT_MAX_FILES`.
- **Reason:** The measured cost is higher than the estimate behind Cal's choice of 2,000 files, so Cal decides whether the limit stays.

- **Terms:**
  - **Changes report:** the list of changed files that the runner in each sandbox sends to the workspace Durable Object after a scan whose changes data changed. A new runner lists at most `FILE_CHANGES_REPORT_MAX_FILES` files.
  - **Changes delta:** an update of the changes list that carries only the rows that change. Branch `calummoore/changes-list-deltas-aedi` builds it, and it ships turned off.
- **Background:**
  - On 26 November 2026 Cal raised the limit from 1,000 to 2,000 files. The estimate then said that a report of 2,000 files costs about 36 ms of Worker CPU, against 27 ms at 1,000 files.
  - A measurement on 28 November 2026 ran the Worker in `workerd` with real sockets and two open tabs. Each report changed one row, as one agent edit does.
  - At 1,000 files a report used about 21 to 32 ms of CPU and wrote 19 storage keys, in one part.
  - At 2,000 files a report used about 55 ms of CPU, wrote 29 storage keys, took two parts, and sent 310 KB to each tab.
  - 55 ms equals the cost of a report before the limit of 1,000 files existed.
- **Problem:** The CPU of a report at 2,000 files is about twice the cost at 1,000 files, not 1.33 times as the estimate said.
- **Impact if no action:** On branches with more than 1,000 changed files, each agent edit costs the Worker about twice the CPU until changes deltas are turned on. Smaller branches cost the same as before.
- **Root question:** Is 2,000 files still the right limit at this measured cost?
- **Options:**
  - **A.** Keep 2,000. Changes deltas remove the cost of each edit when they are turned on. Effort: Small.
  - **B.** Use 1,500. The cost falls, but a branch of 1,619 files still loses some files. Effort: Small.
  - **C.** Go back to 1,000, and raise the limit after changes deltas are turned on. Effort: Small.
- **Left out:** A higher limit. It costs more again before changes deltas are on.
- **Wider fix:** Changes deltas. At 5,000 rows they cut the bytes to each tab for each edit from 590 KB to 0.5 KB.
- **Previous examples:** Decision M4 = F of 20 November 2026 set 1,000 files because of the same cost.
- **Recommendation:** A. The cost is bounded, only large branches pay it, and changes deltas remove it.
- **Action:** ask the user, because the measured cost is higher than the estimate behind Cal's choice.
