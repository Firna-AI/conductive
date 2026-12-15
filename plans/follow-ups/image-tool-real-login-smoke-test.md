# Smoke-test the image call with real logins

- **Severity:** Medium. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Post-merge task.
- **Added:** 2026-12-05, from branch `calummoore/openai-image-generation-limitation-3c36`: the real-login smoke test of its plan, which needs a deployed Worker for the ChatGPT part. On 2026-12-08, Cal moved it after the merge (finding 126, option A), and it gained the checks of image decisions 3 to 5.
- **Location:** `worker/tools/image-chatgpt.ts`, `worker/tools/image-upstream.ts`, `worker/tools/image-upstream-response.ts`, `crates/cnd-tools/src/images/`, "The upstream" in `docs/protocol/image-calls.md`, and `runner/codex-logins.md`.
- **Reason:** The ChatGPT part needs the deployed Worker, because a local Worker answers each ChatGPT request with HTTP 503.

- **Terms:**
  - **Image call:** the workspace tool call that makes one PNG image with `gpt-image-2.6-sunburst` (the default) or `gpt-image-2.6-flare`, chosen by the call. OpenAI shuts down the earlier `gpt-image-2` in its standard API on 10 February 2027. Agents use it as the MCP tool `generate_image` or the CLI command `conductive images generate`.
  - **Image login:** the default Codex login of the sender of a turn, when it is an OpenAI API key or a ChatGPT sign-in. It pays for each image.
  - **ChatGPT sign-in:** a Codex login on the ChatGPT plan of a member. The Worker holds its tokens and sends its requests through the egress Worker `conductive-chatgpt-egress`.
- **Background:**
  - For an OpenAI API key, the Worker calls `https://api.openai.com/v1/images/generations`, or `/v1/images/edits` for a call with reference images.
  - For a ChatGPT sign-in, it calls `POST /backend-api/codex/images/generations` or `/edits`, on the backend that OpenAI selects. A ChatGPT edit sends JSON with an `images` array of `image_url` data URLs.
  - The tests use fake OpenAI and ChatGPT servers only. Nobody has run the call against the real routes.
  - The Worker reads a reply in the Images API form: `data[0].b64_json`, and `data[0].revised_prompt` when it exists. The real ChatGPT reply is not verified.
  - The Worker checks only the form `WIDTHxHEIGHT` of `size`. Which sizes the two models take on the ChatGPT routes is not verified.
  - OpenAI documents both models for `v1/images/generations` and `v1/images/edits` of the standard API. Whether the ChatGPT image routes take them is not verified: Codex 0.170.0 itself sends only `gpt-image-2`.
  - The Worker streams each reference image to OpenAI as it arrives. After a 401 on the paid request it renews the login and answers HTTP 409 `image_login_renewed`, and the tool sends once more with `resend: true`. A 401 on that resend gives `image_login_refused`. A ChatGPT sign-in is signed out only when the account check refuses the renewed login.
  - Codex 0.170.0 sends its image requests with the headers `originator`, a Codex `User-Agent`, and `x-codex-image-turn-id`. It also sends `x-codex-turn-metadata` when it has turn metadata. `codex-rs/ext/image-generation/src/backend.rs` and `codex-rs/login/src/auth/default_client.rs` of the tag `rust-v0.170.0` hold that code.
  - The Worker sends none of these headers. It sends `authorization`, `chatgpt-account-id`, `Accept`, `Content-Type`, and `x-openai-account-routing-override` when the account routing gives one.
  - `runner/codex-logins.md` says to check both ChatGPT image routes, their request bodies, and their required headers at each update of the pinned Codex.
  - A local Worker answers each ChatGPT request with HTTP 503, because no egress Worker runs beside it.
- **Task:** On the deployed app at `conductive.build`, check each of these points from a Claude session and from a Codex session:
  1. With an OpenAI API key as the image login, make one image with no reference image. Check that the file opens, that the reply gives its path, width, and height, and that the agent shows the image in its answer.
  2. With the same login, make an edit with one reference image.
  3. Do the first two checks again with a ChatGPT sign-in as the image login.
  4. In a turn whose sender has no Codex login, also no org Codex login, check that the MCP tool list has no `generate_image`. Check that the CLI refuses `conductive images generate` with "This turn needs a Codex login with an OpenAI API key or ChatGPT sign-in to make images."
  5. With the ChatGPT sign-in, record the shape of a real reply of the generation route and of the edit route, with the image data cut. Compare it with the Images API form that the Worker reads.
  6. With each login kind, make one image with each model, `gpt-image-2.6-sunburst` and `gpt-image-2.6-flare`. Record any `image_model_unavailable` refusal.
  7. With each login kind, try the sizes `auto`, `1024x1024`, `1536x1024`, and `1024x1536`, and one size that should fail, such as `100x100`. Record which sizes each route takes, and the error code of each refusal.
  8. Find out whether the ChatGPT image routes need `originator`, a Codex `User-Agent`, and `x-codex-image-turn-id`. One way uses `curl` from a computer with Codex 0.170.0 signed in to ChatGPT:
     - Take `tokens.access_token` and `tokens.account_id` of the sign-in from `~/.codex/auth.json`. Codex keeps them there when it stores its login in a file, not in a keyring.
     - Send `GET https://chatgpt.com/backend-api/wham/accounts/check` with `authorization: Bearer <token>` and `chatgpt-account-id: <account ID>`. Read the backend origin from the reply, as `worker/tools/image-chatgpt.ts` does.
     - Send `POST <origin>/backend-api/codex/images/generations` with the same two headers, `content-type: application/json`, and the body `{"model":"gpt-image-2.6-sunburst","prompt":"A red cube","size":"1024x1024","quality":"low","background":"opaque"}`.
     - Send it once with the three Codex headers and once without them. Record each status and error text.
- **Impact if no action:** A wrong request, reply shape, or header can make each image call on a ChatGPT sign-in fail. Members then find it before the team does.
- **Needs:**
  - The merged and deployed change, and a cloud computer on the sandbox software of that release.
  - An OpenAI API key, a ChatGPT Plus or Pro sign-in, and a sender with no Codex login.
  - For the eighth point, a computer with Codex 0.170.0 and a ChatGPT sign-in.
- **Done when:** Each point has a recorded result in this file or in the pull request that deletes it, and each failure has its own follow-up item.
- **Related:**
  - `plans/follow-ups/codex-image-resend-timeout.md`: a Codex call with a resend can pass the 600-second Codex limit. A slow ChatGPT edit in this test can show it.
  - `plans/follow-ups/codex-0-177-real-login-check.md`: a check of Codex 0.177.3 with the same logins on the same deployment. Run both tasks in one session.
  - `plans/follow-ups/egress-binding-in-local-preview.md`: the reason why a local Worker answers ChatGPT requests with HTTP 503. When that item is fixed, a local preview can run the ChatGPT points too.
  - `plans/follow-ups/full-image-build-for-agent-tools.md` checks the tool list of deployed workspaces. Its count of calls predates `generate_image`, which the list shows only in a turn whose sender has an image login.
