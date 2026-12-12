# Fable 5.2 can now send fast fields

- **Severity:** Low. **Effort:** Small. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Needs decision.
- **Added:** 2026-12-12, from branch `calummoore/claude-2-1-339-performance-improvements-tgbp`, the probes of review finding 6.
- **Location:** The `CONDUCTIVE_MODELS` setting of the Worker (`worker/env.ts:17`), `docs/protocol/fast-mode.md:71-75`, `runner/fast-mode.md`.
- **Reason:** No user sees a change today, and a fast offer for another model is a product choice.

- **Terms:**
  - **Fast fields:** `speed: "fast"` in the request body and `fast-mode-2026-02-01` in the `anthropic-beta` header. The `claude` program sends them when fast mode is on.
  - **Model list:** the list of models that the app offers. The Worker reads it from `CONDUCTIVE_MODELS`. It marks each model that has fast mode.
- **Background:** `docs/protocol/fast-mode.md:71-75` says that the model list marks each model that has fast mode, and that only a marked model shows the Fast choice. The runner turns on fast mode with `settings.fastMode`, as `runner/fast-mode.md` says.
- **Problem:** On 12 December 2026, offline probes through the SDK showed a change. With fast mode on, Claude 2.1.318 sent the fast fields only for `claude-opus-5-5`. Claude 2.1.339 sends them for `claude-opus-5-5` and `claude-fable-5-2`. It sends none for `claude-sonnet-5-5` or `claude-haiku-5-5`. The model list marks only `claude-opus-5-5` as fast, so members cannot choose Fast on Fable 5.2. Nobody checked whether the real model API serves Fable 5.2 fast.
- **Impact if no action:** Members cannot use a faster Fable 5.2, if the API offers it.
- **Root question:** Does the app offer fast mode for Fable 5.2?
- **Options:**
  - **A.** Keep the model list as it is. Effort: Small.
  - **B.** Check one fast Fable 5.2 request against the real API with a real login. If it works, mark Fable 5.2 as fast in `CONDUCTIVE_MODELS`, and check the price text of the app. Effort: Small.
- **Left out:** Mark it without a real request: the offline probe shows only what the program sends, not what the API serves. Only two approaches are real, because the choice is one mark in a setting.
- **Wider fix:** None. The update list in `runner/sdk-helper/sdk-update.md` already asks which models send the fast fields.
- **Previous examples:** None found.
- **Related:** `plans/follow-ups/claude-fast-mode-live-check.md`: the same live check with a real login can try Fable 5.2.
- **Recommendation:** B. It costs one live request and can give members a faster model.
- **Action:** decide after merge, because the offer is a product choice and no user sees a change today.
