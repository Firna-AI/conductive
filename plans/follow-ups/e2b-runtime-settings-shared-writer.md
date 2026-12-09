# Instabox image repeats the E2B runtime settings

- **Severity:** Low. **Effort:** Small. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-12-09, from branch `calummoore/instabox-sandbox-provider-2bkv`, finding 8, its wider fix of round 1 of its review.
- **Location:** `image/instabox/Dockerfile`, `image/e2b/runtime-settings.sh`, `image/e2b/template-context.ts`
- **Reason:** The direct fix corrects the docs now, and the shared writer changes the E2B build inputs.

- **Background:** The E2B template build writes a generated `runtime-settings.sh` with the pinned Node runtime. The Instabox Dockerfile repeats the Node URL, the checksum, and the install path by hand.
- **Problem:** A Node update must change two places, and nothing checks that they agree.
- **Impact if no action:** The Instabox base image can install another Node runtime than the E2B template, against the base image rule.
- **Root question:** How does one pinned runtime reach both image builds?
- **Options:**
  - **A.** Keep two copies, and add a check that compares them. Effort: Small.
  - **C.** Share the existing E2B `runtime-settings.sh` writer with the Instabox build. The E2B output stays the same. Effort: Small.
- **Left out:** A copy of the whole E2B build, because the two builds differ after the shared steps.
- **Wider fix:** C, because one writer leaves no copy.
- **Previous examples:** Review finding 8 of branch `calummoore/instabox-sandbox-provider-2bkv`.
- **Recommendation:** C. It removes the copy with no change of the E2B image.
- **Action:** fix after merge, apply C, because it changes the build inputs of a provider that the review did not cover live.
