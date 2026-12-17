# Image index entries are racily clean

- **Severity:** Low. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-12-15, from branch `calummoore/cloud-startup-slow-mkap`, its test of the git index on new Instabox machines.
- **Location:** `worker/lifecycle/image-sources/native-command.ts:81` (the `git checkout --force -B` line of `finalizeSourceCommand`).
- **Reason:** The measured cost is under 0.15 s for each repository on the only Instabox image, so the fix can wait.

- **Terms:**
  - **Racily clean entry:** a git index entry whose file mtime is not older than the time git wrote the index. Git cannot trust such an entry, so it rereads the file at the next index refresh, even when no stat data changed. The trace counter `refresh/sum_scan` does not count this work.
- **Background:** The image build checks out each repository, then the build machine stops, and the provider saves its disks. On 15 December 2026, two new Instabox machines from the only Instabox org image had 0 stale index entries in all 10 repositories: every stat field matched to the nanosecond. The machines' git is 2.43.0, which compares the racy check in whole seconds.
- **Problem:** The checkout writes all files and the index in the same whole second, so every entry of every image index is racily clean. The first refresh on each new machine rereads every tracked file: 0.04 to 0.14 s for each repository with up to 2,011 files, and 0.0075 s with a rewritten index.
- **Impact if no action:** Each Instabox branch step pays about 50 to 72 µs for each tracked file, which grows with repository size.
- **Root question:** How does the first index refresh on a new cloud computer skip files that did not change since the image?
- **Options:**
  - **A.** Change nothing. Effort: Small.
  - **B.** In the image build, wait one second after the checkout, then run `git update-index -q --refresh`, so that the saved index has no racy entry. It adds about 1 s and one read of each file to each repository build. It does not help Boat, where the restore changes the stat data. Effort: Small.
  - **C.** Refresh each index in the background at the start of a cloud computer, beside the fetch step. On Boat it competes with the lazy restore for reads. Effort: Medium.
- **Left out:** `core.checkStat=minimal`, because the racy check uses only the mtime. A git build with nanosecond racy checks, because option B gives the same result without a new git.
- **Wider fix:** B. It makes each image index trusted on a new machine for every repository size.
- **Previous examples:** None found.
- **Related:** `plans/follow-ups/restored-git-index-full-reread.md`: the same branch step on Boat, where the stat data changes and git rereads every file for that reason.
- **Recommendation:** B. It is the smallest change that removes the reread on Instabox.
- **Action:** fix after merge, apply B, because the measured cost is small.
