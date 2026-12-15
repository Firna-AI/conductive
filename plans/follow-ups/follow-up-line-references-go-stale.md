# Follow-up line references go stale unseen

- **Severity:** Low. **Effort:** Medium. **Confidence:** High. **Harder later:** No.
- **Kind:** Needs decision.
- **Added:** 2026-12-12, from branch `calummoore/claude-2-1-339-performance-improvements-tgbp`, review round 1, the blocked wider fix of finding 4.
- **Location:** `plans/follow-ups/*.md`. A new developer script, such as one under `tools/`.
- **Reason:** A new tool needs the user's agreement that it is a report and not a gate.

- **Terms:**
  - **Line reference:** a reference in a follow-up item of the form `` `path:N` `` or `` `path:N-M` ``. The item template asks for a line with each file path.
- **Background:** Follow-up items cite code and docs by path and line. When another branch moves the cited text, the reference points to other text. Nothing reports it. A reader then finds the wrong code or rule. The `git-merge` skill asks for a manual check of changed `plans/` lines after a merge, and the `plans` skill asks a fresh check to read each line.
- **Problem:** No check reports a line reference after the cited text moves. On `origin/main`, `plans/follow-ups/claude-skips-large-rules-file.md` cites the public guide four times: `src/marketing/docs/cloud-computer.md:278` and `:324`, each twice. The cited text is at `:280` and `:326`. The section "How the guide references went wrong" below gives the history from `git log -p`.
- **Impact if no action:** Readers of open items follow wrong references, and each branch that edits an item finds them again by hand.
- **Root question:** How do follow-up items keep references that readers can follow after other branches move the cited text?
- **Options:**
  - **B.** Put the function, test, or heading beside each line reference. Cost: longer items, and the line still goes stale. Effort: Small.
  - **C.** Add a rule to the shared `plans` skill: cite a symbol or heading with each line, and check the references after each merge. Cost: it changes a shared rule that the user owns. Half of it repeats an existing `git-merge` rule that did not stop this case. Effort: Small.
  - **D.** Write a developer script that reports moved line references. For each reference, it finds the commit that last wrote the reference line with `git blame`. It maps the cited lines through `git diff <that commit> HEAD -- <path>`, and it reports a reference whose lines changed or moved. It never fails a build or a gate. Run it from the merge step and from the fresh check. Cost: a new tool with tests and a README entry. The merge step and the fresh check live in the shared `git-merge` and `plans` skills, so D also changes shared rules that the user owns, as C does. Risk: a reference that was wrong when its line was written maps to the same wrong line, so D does not find it. Effort: Medium.
- **Left out:**
  - No line numbers: the item template asks for them.
  - A manual recheck of each line reference. It was option A of the review finding and the direct fix in that branch, so this item keeps the letters B, C, and D and has no A.
- **Wider fix:** D. It finds a moved reference for any reason, also a move on `origin/main` by another branch.
- **Previous examples:** The guide references of `plans/follow-ups/claude-skips-large-rules-file.md` hold two cases. PR #732 moved the cited text and left the references stale. PR #733 then wrote references that were wrong from that commit. The section below gives both. PR #741, commit `429d6eb5d`, changed one guide line in place, so the cited lines did not move.
- **Related:**
  - `plans/follow-ups/doc-references-unchecked.md`: the same class for relative links and heading anchors. One tool can check both.
  - `plans/follow-ups/related-references-are-one-sided-or-stale.md`: the same class for **Related** lines.
  - `plans/follow-ups/section-move-stale-citations.md`: the same cause. A citation in an item goes stale when another change moves the cited text. That item covers a section that moves to another page. Its option E cites a section as a heading link, which is close to option B here. No options conflict.
- **Recommendation:** D. Only a mechanical check finds every moved reference.
- **Action:** ask the user, because D adds a new tool and the user decides whether it runs as a report or a gate.

## How the guide references went wrong

- PR #718, commit `74baa08d0` of 3 December 2026, wrote the references as `cloud-computer.md:271` and `:317`. The cited text was at those lines then.
- PR #732, commit `1ac0804d0` of 9 December 2026, moved the cited text 2 lines down, to `:273` and `:319`. It did not change the item. So the references went stale on `origin/main`.
- PR #733, commit `aaba198eb` of 10 December 2026, moved the cited text 7 more lines down, to `:280` and `:326`. It changed the item too, and it added 7 to each reference, from the stale lines. So it wrote `:278` and `:324`, which were wrong from that commit.
- PR #741, commit `429d6eb5d` of 12 December 2026, changed one guide line in place. The cited text stayed at `:280` and `:326`.
- The branch `calummoore/claude-2-1-339-performance-improvements-tgbp` corrects the four references to `:280` and `:326`.
