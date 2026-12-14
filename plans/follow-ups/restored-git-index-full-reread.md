# A restored git index rereads every file

- **Severity:** Medium. **Effort:** Small. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Needs decision.
- **Added:** 2026-12-14, from branch `calummoore/cloud-startup-slow-mkap`, its measurement of cold git on a new Boat cloud computer.
- **Location:** `worker/lifecycle/start-command.ts:56-68` (the branch step), `worker/lifecycle/image-sources/native-command.ts:81` (where the image build checks out each repository), `image/install-system.sh:13` (the system git config of the image).
- **Reason:** Option A changes how git finds edits on every cloud computer, which no requirement covers.

- **Terms:**
  - **Org image:** the saved snapshot that every new cloud computer of an org starts from. It holds each repository with its `.git/index`.
  - **Git index:** the file `.git/index`. It stores the hash and the stat data of each tracked file: size, times, and inode number. When the stat data of a file differs, git reads and hashes the file again.
  - **Lazy restore:** a new Boat cloud computer starts before its files are on its disk. Until the restore ends, FUSE layers serve `/home/user` and the system folders, and download each file on first read. Boat then reports `hydrated: true` and swaps in the real ext4 disk.
  - **Ready:** the start phase in `worker/lifecycle/start-machine.ts:150-203` that waits until the provider reports the machine ready. It runs no guest command today.
- **Background:** A create runs the branch step after the fetch. It checks out a new branch at a pinned start commit, or at `refs/remotes/origin/<start branch>`, where the start branch falls back to the base branch and then the default branch. A branch that exists gets a plain `git checkout`. In production, from 7 to 14 December 2026, the branch step of Boat creates took 7 s at the median and 28 s at p90.
- **Problem:** On 14 December 2026, a test from one Boat org image found every index entry stale, because the index holds the inode numbers of the build machine, and the FUSE layer and later ext4 give new ones. So git reads every tracked file at the first index refresh: for 14,997 files the checkout took 6.7 s cold, 5.4 s warm, and 0.1 s with a fresh index, and for 9,871 files it took 38.5 s cold at 3.7 ms per file. The index refresh was 88 % to 99 % of each checkout, and hydration ended 197 s after ready.
- **Impact if no action:** Each Boat create pays 0.6 to 38 s at the branch step, and the first git command after hydration pays 0.2 to 5.4 s more. The low ends come from a third repository of 676 files.
- **Root question:** How can the first git commands on a new cloud computer avoid reading every tracked file?
- **Options:**
  - **A.** Set `core.checkStat=minimal` and `core.trustctime=false` with `git config --system` in `image/install-system.sh`, beside the credential settings. Git then checks only the size and the whole-second mtime, which the restore keeps. Risk: `git status`, `git diff`, and `git commit -a` that agents and members run can miss an edit that keeps both. The runner's change list stays correct, because `crates/cnd-runner/tests/repository/stat_tests.rs` already requires that such an edit shows under these two settings. The evidence is from Boat only, so a test on Boat and on Instabox must confirm that the cold cost drops to the measured `lstat` time of 0.5 to 1.9 s. Effort: Small.
  - **B.** Run `git update-index -q --refresh` in the background as the first command after ready. The full read still happens, competes with the fetch, and comes back after hydration. On 14 December 2026, Cal rejected read-ahead of git files for now, until a measurement confirms the cause. This measurement confirms the cause for the branch step. Effort: Small.
  - **C.** Ask Boat to keep inode numbers and ctimes through the restore and the swap to ext4. It depends on the provider. Effort: Large.
- **Left out:** Waiting for `hydrated`, because the wait was 197 s. `git read-tree`, because it leaves no stat data, so git still reads every file. An fsmonitor hook that reports no change, because it can hide real edits.
- **Wider fix:** C. Stable stat data also helps the runner's `git status` on the real index and every tool that trusts inode numbers.
- **Previous examples:** None found. The runner's first scan also rereads every file, but by design: it rebuilds a private index with `git update-index --index-info`, which stores no stat data, as `crates/cnd-runner/README.md` says ("Private indexes discard restored stat data"). Neither option changes that.
- **Related:**
  - `plans/follow-ups/measure-runner-ready-start.md`: the same restore. Options A and C help only the runner's `git status` on the real index, not its private index refresh.
  - `plans/follow-ups/old-disk-view-after-restore.md`: the same Boat restore and its swap of the disk view. Its report to Boat can carry option C.
  - `plans/follow-ups/fetch-waits-on-lazy-first-reads.md`: the same restore. Its option C also needs Boat, so one request to Boat can cover both.
- **Recommendation:** A. One config change removes both full reads. C protects the codebase best, but it depends on Boat.
- **Action:** ask the user, because option A changes how git finds edits on every cloud computer, which no requirement covers.
