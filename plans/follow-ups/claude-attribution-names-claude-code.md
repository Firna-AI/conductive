# Claude attribution names Claude Code

- **Severity:** Low. **Likelihood:** Common. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-11-09, from the options check of the plan for agent instructions on the branch `conductor/conductor-prompts`.
- **Location:** `runner/sdk-helper/src/providers/claude.ts:83-86`, where the adapter builds the flag settings of each Claude start, and `runner/sdk-helper/src/providers/claude.ts:184`, where it passes them through `claudeStart` of `runner/sdk-helper/src/providers/claude-effort.ts:49-60`.
- **Reason:** The change that found it adds the agent instructions, and the attribution of commits and pull requests is a separate setting with its own naming choice.

- **Terms:**
  - **Attribution:** the text that Claude adds to git commits and pull
    request descriptions, such as a `Co-Authored-By` trailer. The Claude
    Agent SDK setting `attribution` controls it.
- **Background:** The agent runner starts Claude through the Claude Agent
  SDK 0.3.339, and it sets no `attribution` setting. `attribution` is a key
  of the `Settings` type of the SDK. So the flag settings of each Claude
  start can hold it. The type docs of that SDK say that each field of
  `attribution` defaults to the standard Claude Code attribution, and that
  an empty string or `false` hides it. The section "Names in the product"
  of `docs/protocol/agents-and-sessions.md` says that user-facing text
  never uses "Claude Code" as a name of the product or of its features.
- **Problem:** Claude tells its model to add the standard Claude Code
  attribution to each commit and pull request description. A probe on 12
  December 2026 started Claude 2.1.339 and 2.1.318 directly, with no SDK
  and no runner. It gave a short custom system prompt and no `attribution`
  setting. In both versions, the first model request held a reminder with
  `Co-Authored-By: Claude …` and
  `🤖 Generated with [Claude Code](https://claude.com/claude-code)`.
  `attribution: false` removed the reminder. A custom object put its own
  text in place of the default text. The grade of Confidence is High,
  because this run shows the default text with a custom system prompt.
- **Impact if no action:** The repositories of users can show "Claude Code"
  in the commits and pull requests that Conductive agents make.
- **Root question:** What attribution should the commits and pull requests
  of Conductive agents carry?
- **Options:**
  - **A.** Keep the default attribution. Cost: no change. Risk: the
    commits and pull requests of agents keep the name "Claude Code",
    against the naming rule. Effort: Small.
  - **B.** Set `attribution` to text that follows the naming rules, such as
    a commit trailer and a pull request line that name Conductive and an
    agent powered by Claude. Cost: one key in the flag settings of each
    Claude start, a test that checks it, and the choice of the text. Risk:
    a later Claude version can change the fields of `attribution`. Effort:
    Small.
  - **C.** Hide all attribution with `attribution: false`. Commits then do
    not show that an agent wrote them. Effort: Small.
- **Left out:** A line in the agent instructions that asks for other
  attribution text, because the setting is the supported control, and the
  line would conflict with the default text that Claude gets.
- **Wider fix:** None, because the fix is one setting in one file.
- **Previous examples:** None found.
- **Related:**
  - `plans/follow-ups/claude-skips-repository-agents-md.md`: the same code.
    Its options B and C set a plugin option in the flag settings of each
    Claude start, where option B here sets `attribution`. No options
    conflict.
- **Recommendation:** B. It keeps the record that an agent wrote the change,
  and it follows the naming rule.
- **Action:** ask the user, because the attribution text is a naming choice
  that no rule settles.
