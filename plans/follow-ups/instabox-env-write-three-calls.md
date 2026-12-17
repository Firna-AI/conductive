# The environment write makes three slow calls

- **Severity:** Medium. **Effort:** Medium. **Confidence:** High. **Harder later:** No.
- **Kind:** Needs decision.
- **Added:** 2026-12-14, from branch `calummoore/cloud-startup-slow-mkap`, its measurement of one Instabox create by hand.
- **Location:** `worker/sandbox/machine/environment.ts:26-72` (`writeEnvironment`), `worker/sandbox/machine/environment.py:27` and `:76` (`prepare`, `commit`), `worker/sandbox/instabox/environment.ts:23-55` and `:75-85`, `worker/sandbox/instabox/file-input.py`, `worker/sandbox/e2b/environment.ts:31-41`, `worker/sandbox/e2b/process.ts:86`.
- **Reason:** Option B is a single guest command for one provider, the same kind of change that Cal rejected for the status read on 14 December 2026, so the user must choose.

- **Terms:**
  - **Guest call:** a call that runs inside the machine, an exec or a file read. On Instabox each guest call costs 1.8 to 2.2 s after the connect, even for `true`. A control call, such as a read of the machine, costs 0.16 s.
  - **Environment file:** `/run/ascii-secrets/env.sh` in the machine. It holds the org env vars, `WORKSPACE_TOKEN`, and workspace data, as `worker/lifecycle/sandbox-environment.ts` builds them. The Worker writes it after each create and each resume.
- **Background:** The shared `writeEnvironment` writes the environment file in three guest calls: `prepare` as root, an upload as the user, and `commit` as root. On Instabox the upload sends the values on standard input through `file-input.py`, so the values never go into process arguments or output. E2B uploads with an envd file write as the user instead. Only test orgs run on Instabox today, as `docs/protocol/workspaces-and-sandboxes.md:64-67` says.
- **Problem:** On 14 December 2026, the three Instabox calls took 2.68 s, 2.41 s, and 2.69 s, 7.78 s in total. The helpers did only 0.19 s of work after their start lines, so nearly all of the time is the fixed cost of three guest calls.
- **Impact if no action:** Each Instabox create and resume loses about 5 s that one call would save.
- **Root question:** How can the environment file reach a new machine with fewer slow guest calls?
- **Options:**
  - **A.** Change nothing until Instabox runs real orgs. Effort: Small.
  - **B.** On Instabox, use one root helper call that does `prepare`, reads the values from standard input, and does `commit`. The values still stay out of arguments and output. This saves two calls, about 5 s. E2B keeps its three calls, because it starts each helper with `stdin: false`. On 14 December 2026, Cal rejected one status read through a single guest command, because it is more code for one provider. This option is the same kind of change, with a larger gain of about 5 s for each create and resume. Effort: Medium.
  - **C.** Send the env values with the first command of the next start phase, and remove the separate write. This saves all three calls. It ties the write to the first command of each phase on each provider. Effort: Large.
- **Left out:** Running the three calls at the same time, because each call needs the result of the call before it. Putting `env` in the create body, because a resume also writes the file and has no create body.
- **Wider fix:** None. Each slow guest call needs its own change.
- **Previous examples:** `worker/sandbox/machine/command-status.ts` and `worker/sandbox/machine/command-output.ts` made the guest file reads of one status read at the same time, to cut the same fixed cost.
- **Related:**
  - `plans/follow-ups/instabox-create-queue-wait.md`: the same create. The two options C conflict: option C here removes the write, and option C there starts it earlier.
  - `plans/follow-ups/long-org-env-vars-stop-sandbox-starts.md`: the env text in `worker/sandbox/machine/environment.ts:46-48` that options B and C move.
- **Recommendation:** B. It saves about 5 s of each Instabox create and resume, and the values still stay out of arguments and output.
- **Action:** Cal chose option B on 15 December 2026. The workspace "Start speed: one Instabox environment write" builds it in its own pull request, which deletes this item.
