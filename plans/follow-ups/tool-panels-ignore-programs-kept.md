# Two tool panels ignore kept programs

- **Severity:** Low. **Likelihood:** Rare. **Effort:** Small. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-12-09, from branch `calummoore/instabox-sandbox-provider-2bkv`, the area D review, outside the scope of round 1 of its review.
- **Location:** `src/chat/components/SandboxState.tsx:84`, `src/terminal/TerminalTool.tsx:100`
- **Reason:** The review found them outside the diff, and a user meets them only in a race.

- **Terms:**
  - **Memory stop:** A stop that keeps the running programs in memory, on the providers that can keep memory, E2B and Instabox.
  - **`programsKept`:** The field of a stopped workspace that says whether its stop kept the running programs. `src/shared/workspace-read.ts` reads it.
- **Background:** After a memory stop, the stopped bar and the sandbox notice say "Your files, chat, and running programs are saved." `src/shell/workspace/notice-copy.ts` holds those words, and `src/shell/workspace/sandbox-view.ts` chooses them from `programsKept`. The shell mounts no tool while the sandbox is down, and shows that notice in its place.
- **Problem:** `SandboxState` and `TerminalTool` keep the words of a cold stop, "Your files and chat are saved.", and ignore `programsKept`.
- **Impact if no action:** A user can read that the programs ended when they did not. The shell shows its own notice in place of a tool while the sandbox is down, so the two panels show their words only in two cases. One case is a race: the panel renders for a moment before the shell sees the stop. The other is a chat with no host: `WorkspaceChat` takes an optional `host` (`src/chat/WorkspaceChat.tsx:96`) that draws the sandbox bar, and without it the chat draws `SandboxState` itself.
- **Root question:** How do all stopped panels choose their words from one source?
- **Options:**
  - **A.** Pass `programsKept` to both components, and use the shared words of `notice-copy.ts`. Effort: Small.
- **Left out:** Change nothing, because the words would stay wrong in the race. Only one real fix exists.
- **Wider fix:** None, because option A already makes the shared words the one source.
- **Previous examples:** The sandbox notice in `src/shell/workspace/notice-copy.ts` had the same gap until it read `programsKept`. Its test is in `src/shell/workspace/SandboxNotice.test.tsx`.
- **Related:** `plans/follow-ups/standalone-chat-archive-clock.md` and `plans/follow-ups/archived-computer-unknown-outcome.md`: the same code, the words of `SandboxState.tsx` and `notice-copy.ts`. No options conflict. Make the second change on top of the first.
- **Recommendation:** A. It gives every stopped panel the same words.
- **Action:** fix after merge, apply A, because the components are outside the reviewed diff.
