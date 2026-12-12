# Helper archive ships unused peer packages

- **Severity:** Low. **Effort:** Medium. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-12-12, from branch `calummoore/claude-2-1-339-performance-improvements-tgbp`, review round 1, the check of finding 5.
- **Location:** `runner/sdk-helper/scripts/package.mjs:36-37`, where the copy skips only lock packages with `metadata.dev === true`, and `runner/sdk-helper/package-lock.json`.
- **Reason:** The archive already shipped these packages on `origin/main`, and that branch only moved the SDK pin.

- **Terms:**
  - **Helper archive:** the release part `sdk-helper` that `runner/sdk-helper/scripts/package.mjs` builds. It holds the helper bundles and the npm runtime packages.
  - **Peer package:** a package that `@anthropic-ai/claude-agent-sdk` names as a peer dependency. npm installs it and marks it `"peer": true` in the lock file.
- **Background:** `package.mjs` copies every lock package that is not marked `dev`. The SDK names `@anthropic-ai/sdk`, `@modelcontextprotocol/sdk`, and `zod` as peers. `@modelcontextprotocol/sdk` brings `express`, `hono`, and `cross-spawn`.
- **Problem:** On 12 December 2026, 103 of the 121 non-dev lock packages carried `"peer": true`. The helper bundle keeps each npm package external, at `runner/sdk-helper/scripts/build.mjs:20`. The helper code imports `@anthropic-ai/claude-agent-sdk` and `yaml`, for example at `runner/sdk-helper/src/providers/skill-metadata.ts:3` and in `runner/sdk-helper/src/providers/skill-yaml.ts`. It also finds the program files of the platform package of the SDK and of `@openai/codex/bin/codex.js`, at `runner/sdk-helper/src/providers/binaries.ts:11-17`. The `sdk.mjs` of the SDK imports only Node modules, so it does not load `@modelcontextprotocol/sdk` or another peer. So the archive ships packages that no helper code loads, including `cross-spawn` 7.0.6 with three Windows-only advisories.
- **Impact if no action:** The archive is larger than it needs to be, and audits report advisories in code that never runs.
- **Root question:** Which npm packages must the helper archive ship?
- **Options:**
  - **A.** Leave out each peer package that no bundle loads. Add an archive test that starts the helper from the archive. Cost: a later SDK that loads a peer would fail at runtime without the test. Effort: Medium.
  - **B.** Keep all packages, and record why. Cost: one note beside the copy rule in `package.mjs`. Risk: the archive keeps its size, and each audit keeps reporting advisories of code that never runs, so each later dependency record must judge them again. Effort: Small.
- **Left out:** Bundle the SDK into the helper: the SDK starts its own program from its platform package, so the packages must stay on disk.
- **Wider fix:** None. The archive build is the one place that chooses the packages.
- **Previous examples:** None found.
- **Related:**
  - `plans/follow-ups/dependency-record-skips-brought-advisories.md`: the same evidence. Both items come from the same review finding of the SDK move to 0.3.339. Both name `cross-spawn` 7.0.6 with three Windows-only advisories, which comes through the peer package `@modelcontextprotocol/sdk` 1.32.2. That item makes each dependency record name such advisories. Option A here removes these packages from the archive, so later records have fewer advisories to judge. No options conflict.
- **Recommendation:** A. It ships only code that runs.
- **Action:** fix after merge, apply A, because the packing rule predates this branch and needs its own release check.
