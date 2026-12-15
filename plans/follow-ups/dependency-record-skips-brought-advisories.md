# Dependency record skips brought advisories

- **Severity:** Low. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Needs decision.
- **Added:** 2026-12-12, from branch `calummoore/claude-2-1-339-performance-improvements-tgbp`, review round 1, the blocked wider fix of finding 5.
- **Location:** The **Signals** line of the record template, line 155 of `SKILL.md` of the shared `dependencies` skill of the `futex-ai/skills` repository, under "The record" at line 145.
- **Reason:** The skill is shared across repositories, and the user owns its rules.

- **Terms:**
  - **Dependency record:** the block of labels that the `dependencies` skill asks for each new or changed dependency, in the plan or the pull request description.
- **Background:** The record has a **Signals** label for "open advisories". The line reads: `- **Signals:** <last release, last commit, downloads or stars, maintainers, open advisories>`. It does not say whether that means only the package itself, or also each package that it brings. `npm audit` and `cargo audit` report both.
- **Problem:** The branch above moved `@anthropic-ai/claude-agent-sdk` to 0.3.339. Its first record named no advisory. `npm audit` in `runner/sdk-helper/` reported three Windows-only advisories for `cross-spawn` 7.0.6, which comes through the peer package `@modelcontextprotocol/sdk` 1.32.2. The review found the gap. The record then got the advisories.
- **Impact if no action:** Later records can miss advisories of brought packages, so a reader cannot see that someone judged them.
- **Root question:** How does each dependency record show every open advisory of the code that the dependency brings?
- **Options:**
  - **A.** Change **Signals** in the template to "open advisories of the package and of each package that it brings, from `npm audit` or `cargo audit`, with a judgment for each". Effort: Small.
- **Left out:** A gate step that runs `npm audit`: it is a new check, and it would fail on advisories that do not apply. Only one approach is real, because the gap is one label.
- **Wider fix:** A. The label is the one place where the record asks for advisories.
- **Previous examples:** None found.
- **Related:**
  - `plans/follow-ups/helper-archive-ships-unused-peers.md`: the same evidence. Both items come from the same review finding of the SDK move to 0.3.339. Both name `cross-spawn` 7.0.6 with three Windows-only advisories, which comes through the peer package `@modelcontextprotocol/sdk` 1.32.2. That item asks whether the helper archive must ship such peer packages at all. Option A here makes each record name such advisories, whatever that item decides. No options conflict.
- **Recommendation:** A. It is one sentence in the template.
- **Action:** ask the user, because the change is to a shared skill that the user owns.
