# Two tool panels ignore kept programs

- **Severity:** Low. **Likelihood:** Rare. **Effort:** Small. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-12-09, from branch `calummoore/instabox-sandbox-provider-2bkv`, the area D review, outside the scope of round 1 of its review.
- **Location:** `src/chat/components/SandboxState.tsx:84`, `src/terminal/TerminalTool.tsx:100`
- **Reason:** The review found them outside the diff, and a user meets them only in a race.

- **Background:** After a stop that kept the running programs, the stopped bar and panels say "Your files, chat, and running programs are saved." The shell mounts no tool while the sandbox is down and shows that panel.
- **Problem:** `SandboxState` and `TerminalTool` keep the cold-stop words and ignore `programsKept`.
- **Impact if no action:** In a race, or in a chat without a host, a user can read that the programs ended when they did not.
- **Root question:** How do all stopped panels choose their words from one source?
- **Options:**
  - **A.** Pass `programsKept` to both components and use the shared notice copy. Effort: Small.
- **Left out:** Change nothing, because the words would stay wrong in the race. Only one real fix exists.
- **Wider fix:** None.
- **Previous examples:** Milestone 8 of branch `calummoore/instabox-sandbox-provider-2bkv`.
- **Recommendation:** A.
- **Action:** fix after merge, apply A, because the components are outside the reviewed diff.
