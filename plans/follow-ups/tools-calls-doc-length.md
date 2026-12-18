# The workspace tool calls page passes 300 lines

- **Severity:** Low. **Effort:** Medium. **Confidence:** High. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-12-05, from branch `calummoore/openai-image-generation-limitation-3c36`, which added the image call section to the page.
- **Location:** `tools/calls.md`.
- **Reason:** The page was already over the limit on `main`, and its split moves sections of every call, not only the image call.

- **Terms:**
  - **Workspace tools:** the `conductive` CLI and MCP server in each sandbox, which make the calls of the Worker under `/v1/tools/`.
  - **Stub section:** a short section that keeps the heading of a moved section and links to its new page, so that old links still work.
- **Background:**
  - `tools/calls.md` gives each call of the workspace tools with its options and replies. `tools/README.md` links it, and 10 Markdown files in the repository name it.
  - The always-on rules say: "Keep files short. Target about 200 lines and split a file that passes 300."
  - The page had 358 lines on `main` on 2026-12-05. The image call branch added the section "Image generation" and brought it to 386 lines.
  - Its sections and their first lines on 2026-12-05: "The calls" (9), "Image generation" (73), "Secrets" (96), "Reach, turns, and rights" (140), "Workspaces" (161), "Sessions" (268), "Session watches" (319), "Sections and previews" (353), and "Message files" (376). "Workspaces" is the longest, with about 107 lines.
- **Problem:** The page has 386 lines, more than the 300-line limit, and no item holds its split.
- **Impact if no action:** Each later change to a call meets the split rule again, and readers scan a long page to find one call.
- **Root question:** How does the calls page of the workspace tools get back under 300 lines with no change of any call?
- **Options:**
  - **A.** Move "Workspaces" and "Sessions" with "Session watches" to two linked pages under `tools/`, such as `tools/workspace-calls.md` and `tools/session-calls.md`. Keep a stub section for each moved heading. Update the links of the 10 files that name the page where they point to a moved heading. Effort: Medium.
  - **B.** Move each call group to its own page, and keep `tools/calls.md` as an index. More files, and each link changes. Effort: Medium.
- **Left out:** Shortening the text in place is left out, because the rules forbid compacting text to meet a limit.
- **Wider fix:** None. A length check for Markdown would be a new gate, which needs the user.
- **Previous examples:** `plans/follow-ups/split-agent-runner-and-secrets-docs.md` holds the same kind of split for `docs/protocol/tokens-and-secrets.md`.
- **Recommendation:** A. It brings the page under 300 lines with the fewest moved links.
- **Action:** fix after merge, apply A, because the split changes no call and serves no requirement of the image call.
