# Split two protocol docs over the length target

- **Severity:** Low. **Effort:** Medium. **Confidence:** High. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-11-24, from branch `calummoore/skill-widget-tab-page-dtzl` (skill tabs), docs milestone item 4. Extended on 2026-12-05 from branch `calummoore/openai-image-generation-limitation-3c36`, which grew `tokens-and-secrets.md` again.
- **Location:** `docs/protocol/agent-runner.md`, `docs/protocol/tokens-and-secrets.md`
- **Reason:** The split moves many requirements and anchors that have nothing to do with skill tabs, so it does not belong in that change.

- **Source:** Implementation.
- **Category:** Docs or spec.
- **Background:** The `documentation` skill sets a target of about 250 lines for each protocol doc. It says to split a doc that passes the target into linked pages when you touch it. The skill tabs change added only pointer lines to these two docs, and put the details in `docs/protocol/skill-tabs.md`. The changes deltas change moved the section "Out of memory" of `agent-runner.md` to `docs/protocol/out-of-memory.md`, with a stub heading at its old place. Since branch `calummoore/runner-watch-recovery-and-watch-rules-vd5e` merged, `docs/protocol/repository-watch.md` links the section "The agent runner" of `agent-runner.md`, in the reason for its rule on folders that the runner cannot read. When the split moves that section, update that link.
- **Problem:** On 2026-12-09, `agent-runner.md` has 261 lines and `tokens-and-secrets.md` has 273 lines. Both pass the target. On 2026-12-05, the branch that added the image call grew `tokens-and-secrets.md` to 260 lines and split nothing. The branch that adds Instabox as a third sandbox provider grew both docs again and split neither.
- **Impact if no action:** The two docs get harder to read and to review, and each new rule makes the later split larger.
- **Root question:** How do these two docs return under the length target without breaking the links into them?
- **Options:**
  - **A.** Split each doc into linked pages by topic, as other protocol docs do (for example `skill-mentions.md` and `skill-sources.md`). Keep each moved anchor reachable: update each link in `docs/`, the READMEs, `src/marketing/docs/`, and the code comments that point to a moved section. Effort: Medium.
  - **B.** Shorten the docs in place by removing repeated reasons and history. Risk: few lines are repeated, so B may not reach the target. Effort: Small.
- **Left out:** Change nothing, because the length rule stays in force.
- **Wider fix:** None. The `documentation` skill already holds the rule.
- **Previous examples:** `docs/protocol/github-banner.md` (about 320 lines) and `docs/protocol/explain.md` (about 312 lines) also pass the target.
- **Related:**
  - `plans/follow-ups/failing-file-event-blocks-runner-events.md`: the same doc. Cal chose its option B on 28 November 2026, which changes the retry rule of "The agent runner" in `agent-runner.md`. When the split moves that rule, update the section name in that item.
  - `plans/follow-ups/diff-and-file-labels-miss-used-secrets.md` and `plans/follow-ups/open-tab-labels-miss-new-secrets.md`: the same doc. Both name "Secrets that users enter" of `tokens-and-secrets.md`. When the split moves that section, update its name and path in both items.
  - `plans/follow-ups/image-tool-docs-over-length.md`: three other docs that pass the target after the image call branch grew them. One branch can split them with these two docs.
  - `plans/follow-ups/scan-fails-below-unreadable-folder.md`: the same doc. Cal chose its option B on 7 December 2026, which changes the rules of decision 109 in "The agent runner". When the split moves that section, update the place of those rules in that item.
- **Recommendation:** A. A split by topic reaches the target and follows the pattern of the other protocol docs.
- **Action:** fix after merge, apply A, because the split is unrelated to skill tabs.
