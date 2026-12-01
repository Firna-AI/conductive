# Protocol docs hold dated decision records

- **Severity:** Low. **Effort:** Large. **Confidence:** Medium. **Harder later:** Yes.
- **Kind:** Outside the scope.
- **Added:** 2026-12-01, from the finding checks of branch `calummoore/sandbox-concurrency-x8vk`.
- **Location:** `docs/protocol/`, for example `docs/protocol/stop-and-resume.md` (lines 25, 31-32, 40, and 71) and `docs/protocol/terminal-screen.md:25`.
- **Reason:** the records are in docs that the branch that found the class did not change, and a fix of all of them is a change of its own.

- **Source:** Review. **Category:** Docs or spec.
- **Terms:**
  - **Protocol doc:** a page under `docs/protocol/` that holds the requirements and the decisions in force for one area.
  - **Dated record:** a sentence that names who chose an option and on which day, such as "Cal chose this on 20 November 2026".
  - **Decision number:** a short name such as "decision 36" that names one dated record, which the plan or the pull request of its change keeps, as "Decision numbers" in `docs/architecture.md` says.
- **Background:** The shared `documentation` skill says that a protocol doc keeps each decision in force with its rejected alternative and its reason. It puts the dated record of each decision in the plan of the change, and then in the pull request description. Many protocol docs on `main` still give the name and the day of a choice next to its reason.
- **Problem:** `grep -E "Cal chose|chose this on|chose .* on [0-9]{1,2} [A-Z][a-z]+" docs/protocol/*.md` finds 53 lines in 30 protocol docs on 2026-12-01. A search for a day, a month name, and a year finds 151 lines in 67 of 177 protocol docs, and some of these can be dated facts that are not decisions, such as `docs/protocol/tokens-and-secrets.md:214`.
- **Impact if no action:** Readers must tell history from requirements in the same paragraph. New changes copy the pattern, as the first commit of branch `calummoore/sandbox-concurrency-x8vk` did in `docs/protocol/workspace-events.md`.
- **Root question:** Where does a reader find the reason of a decision in force, and where its dated record?
- **Options:**
  - **A.** Keep the dated sentences. Change the `documentation` skill in the shared skills repository `futex-ai/skills`, so that a protocol doc may name who chose and when. Cost: the rule changes for every repository of the user. Effort: Small.
  - **B.** Remove the name and the day from each dated record, and keep each reason and each rejected alternative. Do it one protocol doc at a time, with no change of a requirement. Cost: many small doc edits, and a read of each match. Effort: Large.
  - **C.** Do B, and put a decision number in place of each dated sentence, so that the doc points to its record. Cost: B, plus one more term for the reader and a record in each pull request. Effort: Large.
  - **D.** Do B, and add a lint that rejects a dated record in a protocol doc. Cost: a new gate, which the user must approve, and a rule that must tell a decision from a dated fact. Effort: Medium.
- **Left out:** A decision log page under `docs/`, because each protocol doc already holds its reason and the plan or the pull request holds the record, so a page adds a third place for one fact.
- **Wider fix:** D. The rule of the skill alone did not stop a new copy in December 2026.
- **Previous examples:** The first commit of branch `calummoore/sandbox-concurrency-x8vk` added a dated sentence to `docs/protocol/workspace-events.md`, and its review removed it. `plans/follow-ups/skills-comment-decision-labels.md` makes the same split between current behaviour and decision history in code comments.
- **Related:**
  - `plans/follow-ups/decision-numbers-across-plans.md`: the same area, the decision citations of the protocol docs. Its answer decides how option C names a record.
  - `plans/follow-ups/comment-decision-label-lint.md`: the same class in code comments. Its lint and option D can be one lint.
- **Recommendation:** B. It keeps the rule of the skill, and its reason still holds: the plan or the pull request keeps the history when a later decision replaces an earlier one.
- **Action:** ask the user, because A and B have real trade-offs: A keeps the practice of this repository, B keeps the rule of the shared skill, and only the user can say which one stays.
