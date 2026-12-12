# Skill YAML comment names an old Codex

- **Severity:** Low. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-12-12, from branch `calummoore/claude-2-1-339-performance-improvements-tgbp`, review round 1.
- **Location:** `runner/sdk-helper/src/providers/skill-yaml.ts:50`, `runner/sdk-helper/package.json:16`, `runner/sdk-helper/README.md:168`.
- **Reason:** That branch rechecked only the Claude half of the comment.

- **Background:** `skill-yaml.ts` repairs the front matter of a `SKILL.md` as each agent's own reader does. The comment above `repairClaude`, at `skill-yaml.ts:50`, names the agent versions whose readers the code follows. The Codex reader is open source, in the `openai/codex` repository. At the tag `rust-v0.170.0`, `parse_skill_frontmatter_metadata` in `codex-rs/skills/src/parser.rs:44` reads the front matter, and `repair_frontmatter_scalar_fields` at `:98` of the same file retries a failed read.
- **Problem:** The comment says "Codex 0.167.0", but `runner/sdk-helper/package.json:16` pins `@openai/codex-sdk` 0.170.0. Nobody checked the Codex reader of 0.170.0 against `repairCodex`. The section "Update the Claude Agent SDK" at `runner/sdk-helper/README.md:168` lists the checks for an update of the Claude SDK only. No list names the checks for an update of the Codex SDK, so the move of the Codex pin did not check this comment.
- **Impact if no action:** A reader trusts the comment for a Codex version that the helper does not run.
- **Root question:** Does the repair follow the reader of the pinned Codex?
- **Options:**
  - **A.** Check the Codex 0.170.0 reader at `codex-rs/skills/src/parser.rs` of the tag `rust-v0.170.0` against `repairCodex`, and update the comment. Cost: one read of the Codex source, and a code change if the retry differs. Effort: Small.
  - **B.** Do A. Also add a section "Update the Codex SDK" to `runner/sdk-helper/README.md`, beside "Update the Claude Agent SDK", that names this comment and the other places with facts of the pinned Codex. Cost: a search for those places, and one more README section to keep current. Effort: Small.
- **Left out:**
  - Change nothing. The comment then stays wrong for the pinned Codex.
  - Remove the Codex version from the comment. A reader then cannot tell which reader the code follows.
- **Wider fix:** B. A list of checks for each Codex update finds such a comment at the next move of the Codex pin.
- **Previous examples:** The move of the pinned Codex from 0.167.0 to 0.170.0 on 18 November 2026, on branch `calummoore/kyoto-votd`, left this comment stale. `plans/follow-ups/codex-0-170-real-login-check.md` records that move.
- **Recommendation:** B. It fixes the comment, and it adds the Codex update list whose lack let the comment go stale.
- **Action:** fix after merge, apply B, because it needs a check of the Codex source that the Claude update did not cover.
