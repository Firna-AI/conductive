# Check the build free storage on real providers

- **Severity:** Medium. **Effort:** Small. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Post-merge task.
- **Added:** 2026-11-26, from branch `calummoore/check-remaining-storage-9qb7`. Updated on 2026-12-09 for the third provider, Instabox, on branch `calummoore/instabox-sandbox-provider-2bkv`.
- **Location:** `storageCommand`, `STORAGE_COMMAND`, `measureImageStorage`, and `readBuildStorage` in `worker/lifecycle/image-storage.ts`, called from the snapshot phase in `worker/lifecycle/image-build-steps.ts`. `homeDiskPath` in `worker/sandbox/accounts.ts:86-92`. The rules in `docs/protocol/org-image.md:106-126` and `docs/protocol/disk-line.md:62-71`.
- **Reason:** the check needs the deployed change and real Boat, E2B, and Instabox sandboxes.

- **Terms:**
  - **Free storage:** the size and the free bytes of the disk that holds the home folder `/home/user`, which a build of the org image measures with `df` just before it saves the image. The build card shows it, such as "34.7 GB free of 72.0 GB".
  - **Disk line:** the used size of the disk where every write stops, so that a saved disk always fits a resume. On Boat it is 72 GB, as `docs/protocol/disk-line.md` says.
- **Background:**
  - The tests use a fake provider that answers the `df` command with fixed output. No test runs the command on a real sandbox.
  - The command is `df --block-size=1 --output=size,used,avail -- <disk> | tail -n 1`. `homeDiskPath` gives the disk: `/` on Boat and E2B, and `/data` on Instabox, as the free storage rules in `docs/protocol/org-image.md:106-126` say.
  - On a provider with a disk line, the card shows the line as the total, and the free storage is the line minus the used size that the build measured (`readBuildStorage`, `worker/lifecycle/image-storage.ts:27-45`). Boat has a disk line of 72 GB. E2B and Instabox have none, so their card shows the size and the free bytes that `df` gives.
  - On Boat, the home folder is a separate view until Boat's background restore of the disk ends, so `df -h ~` in a new workspace can measure another disk for a time (`docs/protocol/org-image.md:116-119`).
  - Each Instabox machine grows its `/data` disk to 55 GiB, and `/home/user` lies on it, as `docs/protocol/disk-line.md:86` says.
- **Task:**
  1. After the deploy, start Build computer for an org on each provider: Boat, E2B, and Instabox. Check that each good build shows a free storage text on the Cloud computer tab.
  2. On E2B and Instabox, run `df -h ~` in a new workspace of the org, and compare its size and free space with the card.
  3. On Boat, wait until the restore of the disk ends in a new workspace, then run `df --block-size=1 --output=used /`. Check that the card shows 72.0 GB as the total, and 72 GB minus the used size of the build as free, with rounding. The used size of a new workspace can differ a little from that of the build.
  4. Check the Worker logs for the `image_storage_unmeasured` warning.
- **Impact if no action:** A provider whose `df` output or disk layout differs shows no number, or a number for the wrong disk, and nobody notices.
- **Needs:** The deployed change, an org on each provider, and access to the Worker logs. Only test orgs run on `e2b` and `instabox`, so use a test org for each.
- **Related:** `plans/follow-ups/e2b-disk-line.md`, the same rule: an E2B disk line would change what the E2B card shows. `plans/follow-ups/build-card-ignores-refresh-builds.md`, the same card: run this check on a build, not on a refresh. `plans/follow-ups/instabox-production-rollout.md`, work that this task waits for: the Instabox check needs a good build on an Instabox test org, so it waits for the switch build of step 4 of that task.
- **Done when:** Each provider shows a free storage text that matches the measure of its step within rounding, and no `image_storage_unmeasured` warning appears for those builds.
