# Claude silently skips rules files over 4 MiB

- **Severity:** High. **Likelihood:** Rare. **Effort:** Medium. **Confidence:** High. **Harder later:** No.
- **Kind:** Needs decision.
- **Added:** 2026-12-01, from branch `calummoore/using-optional-path-to-global-agents-md-h5oz` (the rules file of the skills repository), review finding 1, which waits for the user's answer.
- **Location:** `runner/sdk-helper/src/providers/rules-file.ts:123-124`, `runner/sdk-helper/src/providers/claude-skills.ts:80-85`, `src/ui/components/settings/skillsRulesFileCopy.ts:74-78`, `docs/protocol/org-skills-rules-file.md:142-158`, `docs/protocol/org-skills-list.md:119-122`, `src/marketing/docs/cloud-computer.md:280`, `src/marketing/docs/cloud-computer.md:326`.
- **Reason:** Option A, the recommendation, changes the promise that agents follow all of a rules file over 32 KiB, which follows from the user's choice of 2026-11-28, so the user must choose.

- **Terms:**
  - **Org rules file:** the file of the org's skills repository whose path an admin saves in the Skills section of the org settings. The runner expands its imports before either agent gets the text.
  - **Large-file notice:** the notice of the Skills section for a saved rules file over 32 KB. It says that agents still follow all of it.
  - **Runner log:** the private log of the runner in the cloud computer. The app does not show it.
  - **Context window:** the most text that a model can read in one request.
- **Background:** The org rules file has no size limit of Conductive's own, and a file over 32 KiB loads in full, as the user chose on 2026-11-28. The helper expands the imports of that file and gives Claude the expanded text as one user rules file. The Skills section, the public guide, and the runner log say that agents still follow all of a large file. Claude itself skips a rules file over 4 MiB. The section "Facts" below gives the details, the decisions, and the code.
- **Problem:** Claude 2.1.339, like 2.1.318, reads a rules file only up to 4,194,304 bytes (4 MiB), and it skips a larger file with only a debug line. In a loopback check, the marker text of a 60 KiB file reached the model request. At 4,194,305 bytes, Claude left the file out and the turn succeeded, while the runner log still said that the file would load in full. A probe of both versions on 12 December 2026 started the program directly, with no SDK and no helper. It gave the same results: a file of 4,194,304 bytes loaded, a file of 4,194,305 bytes was skipped, and the turn succeeded.
- **Screenshot:** In Cloud computer, Skills, with a saved rules file over 4 MiB, the large-file notice says that agents still follow all of it.
- **Impact if no action:** An org can run Claude turns without any of its shared rules while the Skills section says that agents follow them. Imports can push a smaller saved file past 32 KiB or 4 MiB with no warning, and text above the context window can make turns fail.
- **Root question:** What should an admin expect when the delivered rules, after imports, are too large for an agent to use in full?
- **Options:**
  - **A.** Keep Save permissive, and state that the agents' own limits apply. Warn in the runner log on the size of the delivered text, and name Claude's limit of 4 MiB for one file. Change the large-file notice, the guide, and the protocol doc, so that they name the context window and no longer promise the whole file. Cost: new text in three places, and one log warning with its test. Risk: Claude still skips a file over 4 MiB, and only the runner log says so, which the app does not show. Effort: Medium.
  - **B.** Give Claude the expanded text as several ordered rules files, each under the limit of one file. Check their order and content at the provider boundary. Claude reads more user rules files from `rules/` of its settings folder, which `runner/README.md:120-121` keeps empty today, so B changes that rule too. The model still has a finite context window: 4 MiB is about 1 million tokens, so B mostly turns a silent skip into failed turns. Effort: Large.
  - **C.** When the delivered text passes Claude's limit, write a short rules file that tells Claude where the full rules are, so that Claude can read them with a tool. Cost: a second path for the rules text, and a test for each path. Risk: Claude can fail to read the full rules, and a read of 4 MiB still fills the context window. Effort: Medium.
  - **D.** Confirm which rules files each Claude turn loaded, with Claude's `InstructionsLoaded` hook. Show a notice in the session through a new runner message when the org rules did not load. Cost: a new runner message, which the Worker and the app must accept, with a compatible path for older runners. Risk: the hook is a part of Claude that a later version can change. Effort: Large.
  - **E.** Make the lookup expand the imports from GitHub, so that the size notice measures the delivered text. Cost: a second import expansion, in the lookup, that must match the expansion of the helper, and more GitHub reads for each lookup. Risk: the two expansions can differ, and the notice then measures other text. Effort: Large.
- **Left out:**
  - A size limit of Conductive at Save. It refuses files that rules file decision 3 A accepts, and it is a new rejection.
  - A Codex setting. It cannot change how Claude loads its files.
  - A cut of the text at the limit. Rules file decision 3 rejected a cut, because the rules at its end are then lost without notice.
- **Wider fix:** D, because it reports each case where the org rules did not reach a Claude turn, whatever the cause.
- **Previous examples:** In Codex, the repository rules keep their own limit of 32 KiB, and the org rules file takes none of that room (`docs/protocol/org-skills-rules-file.md:156-158`).
- **Related:**
  - `plans/follow-ups/claude-rules-file-shared-by-sessions.md`: the same code. Option B here writes several files into the Claude settings folder that that item makes private for each session.
  - `plans/follow-ups/expanded-rules-defeat-home-deduplication.md`: the same code, `claude-skills.ts:80-85`.
  - `plans/follow-ups/rules-file-imports-unlike-claude.md`: the same code. A size check must measure the text after the imports expand, and that item changes which imports expand.
  - `plans/follow-ups/rules-file-path-spellings-show-missing.md`: the same notice file and the same lookup. Option E here can use the shared path function of its option E to find the files that imports name.
  - `plans/follow-ups/skills-list-stays-loading.md`: the same notice. That item decides when the large-file notice shows (`src/app/skills-lookup.ts:76-94`), and option A here changes its text.
  - `plans/follow-ups/rules-file-save-trim-makes-absolute-path.md`: a weak link. Both items name `runner/sdk-helper/src/providers/rules-file.ts`, but other lines. That item names the path check at `rules-file.ts:49-54` and `:116-120`, and this item names the size warning at `rules-file.ts:123-124`. The fixes are separate.
  - `plans/follow-ups/end-the-runner-protocol-2-route.md`: option D here needs a compatible path for older runners. After the end of the version 2 route, only the shared protocol needs that path.
- **Recommendation:** A, with the runner warning on the delivered size, and the notice, the guide, and the protocol doc naming the context window. It makes the promise true and keeps the permissive Save that the user chose. D best protects the org, because it shows each skipped load in the session.
- **Action:** ask the user, because A changes the promise in `docs/protocol/org-skills-rules-file.md:144-145` and in the large-file notice that agents follow all of a file over 32 KiB, and no recorded user decision covers that change.

## Facts

- On 2026-11-28, Cal chose no size limit of Conductive's own for the org rules file, with a warning for a larger file (rules file decision 3 A). `docs/protocol/org-skills-rules-file.md:142-158` states that a file over 32 KiB still loads in full. 32 KiB is the total of rules files above which Codex warns.
- For a saved file over 32 KiB, the helper writes "The org rules file exceeds 32 KiB. It will load in full." to the runner log (`runner/sdk-helper/src/providers/rules-file.ts:123-124`). It measures the saved file only, before the imports expand.
- The large-file notice reads: "`<path>` is over 32 KB. Agents still follow all of it, but it takes up context in every session." (`src/ui/components/settings/skillsRulesFileCopy.ts:74-78`, `docs/protocol/org-skills-list.md:119-122`). The lookup measures the size from the GitHub tree, so it sees the saved file only.
- The public guide says the same at `src/marketing/docs/cloud-computer.md:280` and `src/marketing/docs/cloud-computer.md:326`.
- The helper gives Claude the expanded text as one user rules file, `~/.conductive/claude/CLAUDE.md` (`runner/sdk-helper/src/providers/claude-skills.ts:80-85`).
- The runner pins Claude with `@anthropic-ai/claude-agent-sdk` 0.3.339 (`runner/sdk-helper/package.json:15`), whose `claudeCodeVersion` is 2.1.339. The program is `runner/sdk-helper/node_modules/@anthropic-ai/claude-agent-sdk-linux-x64/claude`.
- In a run of 2.1.339 on 12 December 2026, the debug log named the limit: "[CLAUDE.md] skipping …/CLAUDE.md: not a regular file or exceeds 4194304 byte limit". The program does not hold this text as one string. It holds "not a regular file or exceeds " and the number apart, so a search of the program for the whole text finds nothing.
- Claude 2.1.318 held the same limit as `FK=4194304` beside its rules file reader. Claude 2.1.339 is compiled ahead of time, so the name `FK` is not in it.
- On 2026-11-16, the user rejected a warning only in the runner log for the skills list, because admins then believe that agents have skills that they do not have (skills decision 7, `docs/protocol/org-skills-list.md:77-79`).
- A run of 2026-11-28 showed that Claude loads a 60 KB user rules file and a 60 KB repository rules file in full.
