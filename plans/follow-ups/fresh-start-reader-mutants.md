# Fresh start readers show missed mutants

- **Severity:** Low. **Effort:** Small. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-12-09, from branch `calummoore/instabox-sandbox-provider-2bkv`, the mutation report of its pull request #733, after the two review fix rounds.
- **Location:** `src/app/api/read-workspaces.ts:57` and `:62`, `src/chat/api/read-workspace.ts:96`, `src/app/api/read-workspaces.test.ts:142-155`
- **Reason:** The review rounds of the branch were used up, and the readers only pass on an optional field that no screen reads yet.

- **Terms:**
  - **Fresh start:** a start record with `fresh: true`. Only the start after a Restart of the cloud computer has it. Older Workers leave the field out.
  - **Missed mutant:** a small change to the code that the mutation run made and that no test failed on.
- **Background:** `readStart` in the app reader and in the chat reader keeps `fresh` only when it is a boolean, and leaves it out otherwise. The test "keeps the mark of a fresh start, and reads a start without a valid mark as a plain start, in the shell and chat readers" checks a `true` value and malformed values in both readers.
- **Problem:** The mutation report of pull request #733 (run 48231795449, job "Mutation report") lists 10 missed mutants on these lines: 5 on `read-workspaces.ts:62`, the spread of `fresh`; 4 on `read-workspaces.ts:57`, the boolean check; 1 on `read-workspace.ts:96`. The test above looks like it should fail on several of them, for example a boolean check that is always true. So either the mutation run did not run that test for these mutants, or the test misses a case, such as `fresh: false`.
- **Impact if no action:** A change to these lines can pass the gate. The fresh start mark can then reach the app in a wrong form, which a later screen would read.
- **Root question:** How does a test fail on each change to the readers of the fresh start mark?
- **Options:**
  - **A.** Run Stryker locally on the two readers with the test file, find why each mutant survived, and add the missing case, such as `fresh: false` kept as `false`. Effort: Small.
  - **B.** If the mutation run did not select the test, fix the test selection of the mutation workflow for files under `src/app/api/`. Effort: Medium.
- **Left out:** A rule that every optional wire field gets a reader test, because the test already exists.
- **Wider fix:** B, when the cause is the selection, because it covers every reader file.
- **Previous examples:** `plans/follow-ups/mutation-runs-miss-miniflare-tests.md` records mutants that the run marks as not seen for another reason.
- **Recommendation:** A. It finds the cause first, and B follows only if the selection is the cause.
- **Action:** fix after merge, apply A, because the review rounds of the branch are used up and no screen reads the field yet.
