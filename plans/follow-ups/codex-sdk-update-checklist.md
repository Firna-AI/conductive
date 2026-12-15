# Codex SDK updates lack a checklist

- **Severity:** Low. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-12-12, from branch `calummoore/claude-2-1-339-performance-improvements-tgbp`, review round 1.
- **Location:** `runner/sdk-helper/src/providers/skill-yaml.ts:50`, `runner/sdk-helper/package.json:16`, `runner/sdk-helper/sdk-update.md:1`, `runner/codex-logins.md:10`.
- **Reason:** Commit `e22acefc4` fixed the stale comment, so the reusable checklist can follow the Claude SDK update.

- **Terms:**
  - **SDK helper:** The package in `runner/sdk-helper/` that runs the Claude and Codex agents.
  - **Pinned Codex:** The `codex` program that the SDK helper selects with the exact SDK version in its manifest.
- **Background:** `skill-yaml.ts` repairs the front matter of a `SKILL.md` as each agent's own reader does. Its comment names the reader versions. For Codex, compare `repairCodex` with `parse_skill_frontmatter_metadata` and `repair_frontmatter_scalar_fields` in `codex-rs/skills/src/parser.rs` in `openai/codex`. Commit `e22acefc4` found the same parser at `rust-v0.167.0` and `rust-v0.177.3`. The comment now names Codex 0.177.3.
- **Problem:** `runner/codex-logins.md` gives update checks for the login routes, image routes and model, and resend after a 502. The SDK helper has no checklist that also covers the skill reader and facts outside the login guide.
- **Impact if no action:** A Codex SDK update can leave version references and descriptions of Codex behavior out of date.
- **Root question:** How should future Codex SDK updates verify facts about the pinned Codex program?
- **Options:**
  - **A.** Keep the checks in `runner/codex-logins.md`. Authors of future updates must find the other version references. Effort: Small.
  - **B.** Add a guide "Update the Codex SDK" beside `runner/sdk-helper/sdk-update.md`. Link to the login checks from that guide and link to the new guide from `runner/sdk-helper/README.md`. Include the skill reader, `runner/subagents.md`, and the probe `runner/sdk-helper/scripts/codex-capabilities.mjs`. Use `e22acefc4` to find the resume test, the provider-thread comment, the sign-in copy and mockup, and the image protocol reference. Effort: Small.
  - **C.** Extend the checklist in `runner/codex-logins.md`. This puts checks for skills and subagents in the login guide. Effort: Small.
- **Left out:**
  - Remove the Codex version from the comment. A reader then cannot tell which reader the code follows.
  - Add a lint for version references. A lint cannot check whether the behavior still matches the description, and a new gate needs approval.
- **Wider fix:** B. A list of checks for each Codex update finds such a comment at the next move of the Codex pin.
- **Previous examples:** Commit `d3c1c5f17` added the comment with Codex 0.167.0 after commit `6f58a0e42` pinned 0.170.0.
- **Related:** `plans/follow-ups/codex-0-177-real-login-check.md` records the checks for the current pin. The guide will record the checks that apply to each update.
- **Recommendation:** B. The checklist lets each Codex SDK update repeat the review that caught the stale comment.
- **Action:** fix after merge, apply B, because the checklist applies to future Codex SDK updates.
