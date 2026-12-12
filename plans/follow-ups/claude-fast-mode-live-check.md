# Check Claude fast mode in a live turn

- **Severity:** Low. **Effort:** Small. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Post-merge task.
- **Added:** 2026-12-12, from branch `calummoore/claude-2-1-339-performance-improvements-tgbp`, review round 2, option D of finding 6.
- **Location:** None.
- **Reason:** The check needs a real Claude login and a cloud computer with the runner that pins Claude 2.1.339.

- **Terms:**
  - **Fast mode:** the faster speed of an agent turn that a member can choose. [Fast mode](../../docs/protocol/fast-mode.md) gives the rules.
  - **Pinned program:** the `claude` program of the Claude Agent SDK that `runner/sdk-helper/package.json` pins.
  - **Remote flag:** a feature flag that the program reads from Anthropic at run time. An offline probe gets only the built-in default.
- **Background:**
  - `runner/fast-mode.md` asks for a fast mode check after each SDK update. The runner sets no `CLAUDE_CODE_SKIP_FAST_MODE_ORG_CHECK`.
  - `runner/sdk-helper/src/providers/claude-speed.ts` reads `fast_mode_state`, `fast_mode_disabled_reason`, and the notification keys `fast-mode-overage-rejected`, `fast-mode-cooldown-started`, and `fast-mode-fallback-model-rejected`.
  - The branch above checked fast mode with offline probes through the SDK and a local fake model API. An offline probe cannot show the real answer of the model API to a fast request, or a remote flag such as a kill switch of fast mode.
  - The Claude Code changelog changes this path between 2.1.318 and 2.1.339. 2.1.321 says that fast mode "now tries standard speed on the same model first" when fast serving is rate-limited.
- **Task:**
  - On a cloud computer with the new runner, start a Claude turn with Fast on, with a real Claude login.
  - Check that the chat shows the fast speed, and that the result of the turn holds a `fast_mode_state` that matches it.
  - When the login meets a rate limit or a usage limit for fast mode, check that the chat shows the fallback that `claude-speed.ts` maps.
  - If fast mode fails because of the account check, choose between two fixes in a new item. One fix sets `CLAUDE_CODE_SKIP_FAST_MODE_ORG_CHECK=1` in `runner/sdk-helper/src/providers/environment.ts`. That reverses the design call of the fast mode change of 12 November 2026, so the user decides. The other fix keeps the account check and changes the text of the chat.
- **Impact if no action:** A member who turns on Fast can get standard speed or a failed turn, and nobody sees why.
- **Needs:** The merged change on a cloud computer, and a real Claude login with fast mode.
- **Related:** `plans/follow-ups/fable-5-2-fast-mode-offer.md`: the same live turn can try one fast Fable 5.2 request.
- **Done when:** a live Fast turn shows the speed and the result fields as the fast mode protocol page says, or each difference has its own follow-up item.
