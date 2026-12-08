# Codex can stop an image call during its resend

- **Severity:** Medium. **Likelihood:** Rare. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-12-07, from round 3 finding 121 of the review of branch `calummoore/openai-image-generation-limitation-3c36`.
- **Location:** `runner/sdk-helper/src/providers/codex.ts`, the setting `mcp_servers.conductive.tool_timeout_sec=600`. `worker/tools/image-lifetime.ts`, `IMAGE_DEADLINE_MS = 480_000`. `crates/cnd-tools/src/client.rs`, `Client::generate_image`.
- **Reason:** Both review fix rounds of the image branch were used, and the defect needs a slow first attempt and a login renewal in the same call.

- **Terms:**
  - **Image call:** the `generate_image` workspace tool. The Worker makes one image with OpenAI and the Codex login of the turn's sender.
  - **Resend:** after the Worker answers HTTP 409 `image_login_renewed`, the tool sends the same request and files once more with `resend: true`.
- **Background:**
  - The Worker gives each image attempt a deadline of 480 seconds, in `worker/tools/image-lifetime.ts`.
  - The tool makes at most two attempts in one MCP call: the first, and one resend after `image_login_renewed`.
  - The runner gives the `conductive` MCP server of Codex a timeout of 600 seconds for each call, in `runner/sdk-helper/src/providers/codex.ts`. Claude gets 30 minutes, in `runner/sdk-helper/src/providers/claude.ts`.
- **Problem:** Two attempts can take up to 960 seconds, so Codex can end the MCP call during the resend.
- **Impact if no action:** A valid image call in a Codex session can fail after the Worker renewed the login, and the agent gets no image.
- **Root question:** How does a Codex image call have time to finish its one resend?
- **Options:**
  - **A.** Set the Codex `tool_timeout_sec` of the `conductive` server to 1200. Update its test in `runner/sdk-helper/src/providers/` and the runner docs. Effort: Small.
  - **B.** Shorten the Worker deadline for each attempt to fit two in 600 seconds. Slow valid images then fail. Effort: Medium.
  - **C.** Remove the automatic resend and give `image_login_renewed` to the agent. This changes image decision 4 of 5 December 2026, so Cal decides. Effort: Small.
  - **D.** Derive the MCP timeout of both agents from one retry budget: the attempt deadline times the attempt count, plus a margin. Effort: Large.
- **Left out:** Keeping 600 seconds leaves the defect. A copy of the files in the Worker for a cheap retry breaks the rule that the Worker keeps no copy.
- **Wider fix:** D. One budget keeps later changes to the attempt count or the deadline in line with the agent timeouts.
- **Previous examples:** None found.
- **Related:** `plans/follow-ups/one-mcp-wait-for-both-agents.md`: the same timeout setting. Its single wait value is a form of D.
- **Recommendation:** A. One setting fixes the defect and keeps the resend contract.
- **Action:** fix after merge, apply A, because both fix rounds of the branch were used and the defect is rare.
