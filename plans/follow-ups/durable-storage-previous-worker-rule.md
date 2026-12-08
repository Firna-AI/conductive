# Previous Worker rule names only D1 migrations

- **Severity:** Low. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-11-23, from branch `calummoore/object-memory-history-and-files-state-14g5` (decision on the rollback of the bucketed projection) and the review of PR #672.
- **Location:** `migrations/README.md:7-15`, `docs/automatic-deploys.md`
- **Reason:** A rule for Durable Object storage is a repository-wide process change outside the memory work.

**Terms**
- **Previous Worker:** the Worker version that was live before a deploy. It runs again after a rollback.
- **Two-PR rule:** a change that the previous Worker cannot read ships first as a reader, and the writer merges only after the reader has been live for at least one hour.

**Background:** "Keep the previous Worker working" in `migrations/README.md` covers D1 schema changes only. The workspace object memory work changed Durable Object storage formats: the file projection, the runner report assembly state, and the history index. Cal approved a two-PR rollout for the file projection on 23 November 2026, by analogy with that rule. The changes deltas change adds a new stored history event, the changes delta, which a Worker from before it cannot read when it is large. It ships in one release that also turns deltas on with the Worker variable `CHANGES_DELTAS` (Cal, 1 December 2026). So a rollback past that release is not safe, as "When a deploy fails" in `docs/automatic-deploys.md` says.

**Problem:** No doc gives a general rule that a Durable Object storage format change keeps the previous Worker working, with the way to ship it. `docs/automatic-deploys.md` gives only the rollouts of single changes, such as changes deltas.

**Impact if no action:** A later change can write a storage format that the previous Worker cannot read, and a rollback then breaks workspaces.

**Root question:** Where does the repository state the previous Worker rule for Durable Object storage?

**Options:**
- **A.** Add a section to `docs/automatic-deploys.md` that applies the previous Worker rule and the two-PR rule to Durable Object storage formats, and link it from `migrations/README.md`. Effort: Small.
- **B.** Add only a line to `AGENTS.md` under Status. Effort: Small.

**Left out:** A lint for storage keys: no reliable signal finds a format change.

**Wider fix:** A is the rule for the class.

**Related:**
- `plans/follow-ups/changes-deltas-live-check.md`: the same case. The rollback limit of changes deltas is the case that the Background cites. A general rule would cover that case.
- `plans/follow-ups/durable-storage-mixed-version-tests.md`: the same cause, from the same review of PR #672. That item asks how a test catches the next storage fault, such as a break of the previous Worker.

**Recommendation:** A.

**Action:** ask the user, because it is a process rule for every agent.
