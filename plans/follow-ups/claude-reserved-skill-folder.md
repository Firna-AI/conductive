# Claude skips reserved skill folder names

- **Severity:** Medium. **Likelihood:** Rare. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-11-17, from PR #426, review finding 402 and its independent check.
- **Location:** `runner/sdk-helper/src/providers/skills.ts:109-116` (the alias choice, with `isClaudeSkillAlias` at `:111`), `runner/sdk-helper/src/providers/skill-metadata.ts:17` (the folder name enters the metadata), `runner/sdk-helper/src/providers/skill-metadata.ts:31-33` (`isClaudeSkillAlias`), `runner/sdk-helper/src/providers/skill-metadata.ts:58-62` (the Claude alias list), and `runner/sdk-helper/src/providers/skill-view.ts:140` (the discovery links).
- **Reason:** The defect requires an unusual folder name, and the branch has used its two feature fix rounds.

- **Source:** Review.
- **Category:** Product bug.
- **Terms:**
  - **Org skill:** A shared instruction folder from an organization's configured public repository.
  - **Helper:** The process under `runner/sdk-helper` that prepares skill files and starts the agent.
  - **Discovery alias:** The name of a link that the helper creates under `.claude/skills`.
  - **Shown name:** The name in the metadata header of `SKILL.md`.
  - **Root skill:** A repository whose root `SKILL.md` makes the repository itself one skill.
- **Background:** Conductive gives selected org skills to both agents, as What loads and Skills in a session in `docs/protocol/org-skills.md` require. The helper prepares a temporary view for Claude. It keeps each safe source folder name as the discovery alias. A root skill uses the repository name.
- **Problem:** `skills/synced/SKILL.md` passes selection with a valid shown name such as `sync-data`. The helper keeps `synced` as its alias. The pinned Claude reader skips that directory before reading its instructions. It also skips `SYNCED` and `synced.`. A root-skill repository named `synced` has the same defect.
- **Impact if no action:** The app lists the skill, and Codex can load it, but Claude cannot discover it. Renaming the source folder or the root-skill repository is a workaround.
- **Evidence:** Static inspection found the following behavior in SDK `0.3.318`, which bundles Claude `2.1.318`. A probe of Claude 2.1.339 follows this list.
  - The additional-directory reader `$Lr` reads `.claude/skills` through `g$`. Its default directory kind is `skills`.
  - `g$` skips a directory when `L9(name)` is true. `L9(name)` compares `Lm(eZt(name))` with `synced`.
  - `eZt` removes trailing dots and spaces. `Lm` folds case and normalizes text.
  - A second filter, `rrt`, removes the reserved alias `anthropic-skills`, in any case. Its list is `JQe=["anthropic-skills"]`.
  - The remote feature flag `tengu_plaid_harbor` controls the second filter and defaults to on. The sandbox's remote flag value was not checked.
  - `skills.ts` accepts all these folder aliases. `skill-view.ts` creates their links. The helper gives no warning when Claude drops one.
  - Claude's model listing uses the alias first, then the shown name when they differ. Its `init` skill list also uses the alias.
  - The app receives no command list. Its generic chat tool line shows `Skill`, without the alias.
  - No native Claude process ran for this check. Only the installed Linux x64 package was read. The other platform packages were not checked.

  A probe on 12 December 2026 ran Claude 2.1.339, which SDK `0.3.339` bundles. That SDK is the new pin. The probe started the program directly, with no SDK, no helper, a local fake model server, and no network. It made the discovery links as the helper makes them. It gave the same behavior as the static inspection of 2.1.318, and 2.1.318 did the same in the same probe.
  - No folder `synced`, `SYNCED`, `synced.`, or `synced ` loaded.
  - The helper never keeps `synced ` as an alias, because `isClaudeSkillAlias` refuses a space (`runner/sdk-helper/src/providers/skill-metadata.ts:31-33`). Such a folder gets a generated alias. So the case of `synced ` is true for Claude, but it shows no defect of this item.
  - The alias `anthropic-skills` was dropped in any case.
  - The model listing gave the alias first, and the `init` list used the alias.
  - The setting `syncClaudeAiSkills: false` did not let `synced` load.
  - Claude 2.1.339 is compiled ahead of time, so a static read shows only its text strings. The short names above, such as `$Lr` and `JQe`, exist only in 2.1.318. The text of `tengu_plaid_harbor` is still in 2.1.339, but nobody can read whether it still controls the filter.
- **Root question:** How can the helper give every selected Claude org skill a stable, readable discovery alias that Claude accepts?
- **Options:**
  - **A.** Generate aliases for `synced` and the spellings that Claude treats as equal. Cover root names too. Extend the existing provider regression test and update the helper README. This depends on that reserved name and misses the separate `anthropic-skills` filter. Effort: Small.
  - **B.** Generate collision-free numbered aliases for every Claude org skill. Keep shown names in the exported metadata. Update precedence, the existing tests, and the helper README. The model sees opaque names such as `conductive-org-skill-N`. Those names can change when a repository adds a skill. Effort: Small.
  - **C.** Give every Claude org skill a stable alias that the helper owns. Use a fixed prefix and a safe form of the shown name, such as `org-pdf`. Use a safe form of the folder name when needed. Add a short hash of the repository path for a clash with another alias or a workspace name.

    Keep the shown name in the exported metadata. Compare org skills with workspace skills by shown name and actual alias, instead of the unused source folder name. Extend the existing regression test and update the helper README. The model sees the new readable alias before the shown name. Cost: one new alias rule in the helper, a change of the precedence compare, and new expected aliases in the existing tests. Risk: a change of a shown name also changes the alias that the model sees. Effort: Small.
  - **D.** Compare Claude's `system`/`init` skill list with the selected user-invocable aliases. Warn once for each missing skill. Add a helper test with the fake Claude query. This can accompany another option. It does not load a missing skill and cannot check skills with `user-invocable: false`. Fake-query support for `init` was not checked. Effort: Small.
  - **E.** Complete A with every reserved alias of the pinned reader. Use Claude's comparisons for `synced` and `anthropic-skills`, including root names. Add unit cases and a README step to recheck the native rules at each SDK update. Record each update proof under `.context/`. A later version can add a reserved name without a signal. Effort: Small.
- **Left out:**
  - Repository renames, omitted skills, or no change fail the loading requirement.
  - A fork of Claude's compiled reader adds maintenance that C avoids.
  - Plugin packaging adds a namespace to skill names and changes the current precedence and duplicate rules.
  - A Worker notice does not load the skill and copies Claude's private rules into another component.
  - A runner snapshot rename loses repository paths. The helper owns discovery aliases.
  - A setting that turns off this directory skip. The static inspection of 2.1.318 found no such setting. For 2.1.339, only the setting `syncClaudeAiSkills: false` was checked, and it did not turn the skip off. The logic of 2.1.339 cannot be read, so other settings were not checked.
  - A test of the real third-party reader is outside the testing rules. Use a one-time inspection when the SDK changes.
- **Wider fix:** C. Repository folder names no longer control Claude discovery. D is an optional detection measure and does not replace the structural fix.
- **Previous examples:** Commit `efb6cc0d2` introduced generated aliases for unsafe folder names after a folder name formed an inline shell command. Its character-only alias check left reserved names unchanged. Numbered aliases for every skill were previously rejected because they hide useful names from the model.
- **Related:**
  - `plans/follow-ups/skill-duplicate-order.md` needs a unique alias for each selected Claude skill. Two safe folders named `review` would otherwise create the same link, and the failed preparation would drop every org skill. Apply C before that item's selection change, or in the same change.
  - `plans/follow-ups/claude-reserved-skill-identities.md` records refused shown names and workspace precedence. C alone does not fix them.
  - `plans/follow-ups/skills-copy-case-change.md`: the same code. Its options B, D, and E change how the helper names a root skill, and option C here makes aliases for the names of root skills. Whichever change lands second must start from the configured name. No options conflict.
  - `plans/follow-ups/linked-claude-skill-loses-precedence.md`: the same code, the workspace precedence in `runner/sdk-helper/src/providers/skills.ts`. Option C here compares org skills with workspace skills by shown name and alias. Option D there changes the precedence read of a linked Claude workspace skill. A change that lands second keeps the rule of the other. No options conflict.
  - `docs/protocol/org-skills-trust.md` gives the repository trust policy, including its effect on workspace skills. This alias change keeps that policy.
- **Recommendation:** C. It gives Claude readable, stable names and gives duplicate folder names distinct aliases. It supersedes the first review's recommendation B. Keep D optional because it cannot verify non-user-invocable skills.
- **Action:** fix after merge, apply C, because the input is rare and the fix does not get harder later.

Extend the test "gives hostile Claude folders safe discovery aliases without losing their shown names" at `runner/sdk-helper/src/providers/skill-safety.test.ts:134` with `synced`, `SYNCED`, `synced.`, `anthropic-skills`, and a root skill named `synced`. Preserve the hostile-name safety cases. Update the `taken-folder` case in `skill-names.test.ts` because a source folder is no longer the discovery alias. Keep normal workspace precedence and shown names. Update the alias description in `runner/sdk-helper/README.md:108-113`.
