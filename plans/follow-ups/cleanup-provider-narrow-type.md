# Cleanup providers accept every active call

- **Severity:** Low. **Effort:** Medium. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-12-09, from branch `calummoore/instabox-sandbox-provider-2bkv`, finding 5, its wider fix of round 1 of its review.
- **Location:** `worker/sandbox/client.ts:65`, `worker/sandbox/instabox/client.ts`, `worker/sandbox/e2b/client.ts`
- **Reason:** The direct fix adds two tests now, and the type change reaches every caller of `providerForAccount`.

- **Terms:**
  - **Cleanup mode:** The internal mode that `providerForAccount(env, fetch, accountId, 'cleanup')` passes to an adapter, so that allocation cleanup only recovers identity and deletes, with no create, connect, or guest setup.
- **Background:** Allocation cleanup asks for a provider in cleanup mode. The E2B and Instabox adapters refuse active calls in that mode at run time. Boat has no cleanup mode, so a Boat client built for cleanup accepts every call. The return type of `providerForAccount` is the full `SandboxProvider` in each mode.
- **Problem:** A caller in cleanup mode can call `create` or `runCommand`, and only a run-time check, or nothing on Boat, stops it. Review finding 5 of the Instabox branch added tests for the two Instabox rules, which detect the class but do not prevent it.
- **Impact if no action:** A later cleanup path can start guest work on an allocation that is being removed.
- **Root question:** How does the type of a cleanup provider allow only the calls that cleanup needs?
- **Options:**
  - **A.** Give `providerForAccount` an overload that returns a narrow `CleanupProvider` type with only `get`, `delete`, and `deleteSnapshot` for the cleanup mode. Effort: Medium.
  - **B.** Add a test for the class that calls every method of each adapter in cleanup mode. It needs the user approval that the `testing` skill asks for a class test. Effort: Medium.
- **Left out:** Change nothing, because Boat already accepts every call in cleanup mode.
- **Wider fix:** A, because the type removes the wrong call.
- **Previous examples:** Review finding 5 of branch `calummoore/instabox-sandbox-provider-2bkv`.
- **Recommendation:** A. The compiler then refuses each active call of a cleanup path.
- **Action:** fix after merge, apply A, because the type change reaches callers outside the branch.
