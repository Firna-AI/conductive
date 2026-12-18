# Model gateway: ChatGPT sign-ins

This doc holds the requirements and the decisions in force for the turns
of Codex on a ChatGPT sign-in, through the [model gateway](model-gateway.md):
the login file of Codex, the renewal of the sign-in, and the rules of the
ChatGPT workspace. It belongs to [Model gateway](model-gateway.md), which
gives the terms. A decision number names a dated record, as
[Decision numbers](../architecture.md#decision-numbers) says.

## The sign-in in a sandbox


- For a ChatGPT sign-in, Codex runs its own ChatGPT mode through the
  gateway (decisions 173 and 175).
- Each session has its own Codex login file. It holds the turn token in
  place of the access token, a placeholder refresh token, and public
  account claims. It holds no real sign-in token.
- Only the sandbox user can read the file. The runner removes it after
  the agent exits, including after Stop or a failed start.
- Neither the turn token nor the gateway address is in the environment
  of Codex or its helpers. The gateway address is in its settings.
- Only the Worker renews the real sign-in. It saves each rotated refresh
  token before using the new access token. Each login has one renewal at a time.
- A renewal and its credential writes continue after the initiating request ends,
  within the Worker's background-task limit.
  Uploads and model answers keep their own request lifetime.
- After an OpenAI 401, a turn can claim one renewal for all its requests.
  The app saves the claim before renewal. Concurrent calls and resends
  share that claim, including after a restart.
- Concurrent 401s for one access token share the turn's claimed renewal.
  A request can use the newer login when that renewal finishes.
  It starts no further renewal.
- A request waits at most 5 seconds for that renewal. If renewal still
  runs, the request gets HTTP 502 with no saved cause.
- A body-less metadata request can replay once after renewal.
- Each `POST /backend-api/codex/responses` upload goes to OpenAI once.
  After its 401, the gateway cancels the answer, renews, and returns
  HTTP 502 with `model_upstream_unavailable`. Codex sends the upload again
  with the renewed login.
- A failed renewal returns a terminal login error with HTTP 403.
- A further 401 returns that terminal error only after recovery ends
  without a newer login. The app saves its reconnect cause only if the
  stored access token still matches the failed token and no renewal runs.
- Reason: a final 401 would make Codex try to renew its placeholder.
- Codex reads the rules of the ChatGPT workspace through the gateway.
  A rule that moves Codex off the gateway fails the turn with a cause.
- The gateway follows the account routing of that workspace in the Worker.
  It gives Codex no routed origin. Codex stays on the gateway.
- The email, account ID, and workspace name of the signed-in account reach the
  sandbox. [Isolation](isolation.md#agent-logins-in-a-sandbox) states the
  risk of commands from a ChatGPT workspace rule.
