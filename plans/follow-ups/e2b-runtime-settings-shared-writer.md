# Instabox image repeats the E2B runtime settings

- **Severity:** Low. **Effort:** Medium. **Confidence:** High. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-12-09, from branch `calummoore/instabox-sandbox-provider-2bkv`, finding 8, its wider fix of round 1 of its review.
- **Location:** `image/instabox/Dockerfile:5-8`, `worker/lifecycle/image-runtime.ts:4-8`, `image/e2b/template-context.ts:36-45`, `image/instabox/snapshot-context.ts`, `image/runtime.md:25-27`, `image/instabox/README.md:148-150`, `image/instabox/snapshot-build.ts:160`, `image/instabox/snapshot-steps.ts:180-183`
- **Reason:** The fix changes the build inputs and the operator build flow of the Instabox base image, and the branch fixed the gap only in the docs.

- **Terms:**
  - **`IMAGE_NODE_RUNTIME`:** The constant in `worker/lifecycle/image-runtime.ts` that pins the version, the archive URL, and the SHA-256 digest of the Node in the base image.
- **Background:** The E2B template build reads `IMAGE_NODE_RUNTIME` in `template-context.ts`. It writes the three values into a file `runtime-settings.sh` in its temporary build folder, and `image/e2b/Dockerfile` reads that file before it runs `install-base.sh`. Git holds no copy of that file. The Instabox `Dockerfile` passes the same three values to `install-base.sh` as literal text. `image/runtime.md` and the Instabox README tell an operator to change both places together.
- **Problem:** A Node update must change two places, and nothing checks that they agree before the build. When only the constant changes, the Instabox build runs for a long time, and `image/instabox/base-check.py` fails it at the end on the Node version. The build takes the expected version from `IMAGE_NODE_RUNTIME` (`snapshot-build.ts:160`) and passes it to `base-check.py` (`snapshot-steps.ts:180-183`), so the check sees the new constant and the old `Dockerfile`.
- **Impact if no action:** A Node update that misses the `Dockerfile` wastes one operator build of the Instabox base image.
- **Root question:** How does one pinned runtime reach both image builds?
- **Options:**
  - **A.** Keep two copies, and add a check that compares the `Dockerfile` text with the constant. Cost: the check is a new gate, which needs the user's approval, and it keeps two places to edit. Effort: Small.
  - **C.** Write the three values from `IMAGE_NODE_RUNTIME` into the Instabox build archive in `snapshot-context.ts`, as `template-context.ts` does for E2B. The `Dockerfile` then reads them as build arguments or from that file. The plain `docker build` command of the Instabox README then needs the values too. The E2B output stays the same. Effort: Medium.
- **Left out:**
  - The direct fix of the review, B there: name the `Dockerfile` in `image/runtime.md` and in the Instabox README. The branch applied it, so an operator now finds both places. This item keeps the letters A and C that the review gave its other options.
  - A copy of the whole E2B build, because the two builds differ after the shared install steps.
- **Wider fix:** C, because one writer leaves no copy.
- **Previous examples:** `image/e2b/template-context.ts`, which already writes the values from the constant for the E2B build.
- **Recommendation:** C. It removes the copy with no change of the E2B image.
- **Action:** fix after merge, apply C, because it changes the build inputs of the Instabox base image, which needs a live build to check.
