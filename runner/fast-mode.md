# Runner fast mode

Status: the shared runner replaces the SDK helper code that sets fast mode on this page. [Milestone 10](../plans/shared-agent-runner.md#milestone-10-the-shared-runtime-in-conductive-runner) builds it, and [Milestone 12](../plans/shared-agent-runner.md#milestone-12-release-parts-and-removal-of-the-old-runner) removes the helper.

These facts belong to this implementation, not to the protocol docs.
[Fast mode](../docs/protocol/fast-mode.md) states the requirements.

- Claude takes `fastMode` in its start settings and in `applyFlagSettings`.
  Codex takes `serviceTierForTurn` on each `turn/start`: `priority` for fast
  and `default` for standard. No thread setting keeps a tier across turns.
- The fast fields of Claude are `speed: "fast"` in the request body and
  `fast-mode-2026-02-01` in the `anthropic-beta` header. Probes of the
  pinned `claude` program 2.1.339, from Claude Agent SDK 0.3.339, showed
  that `fastMode` sends them for `claude-opus-5-5` and `claude-fable-5-2`.
  The program sent no fast fields for `claude-sonnet-5-5` or
  `claude-haiku-5-5`. For `claude-opus-5-5` and `claude-sonnet-5-5`,
  `applyFlagSettings` gave the same result as the start settings. Probes
  of 2.1.318 showed the fast fields only for `claude-opus-5-5`.
- Probes of 2.1.339 showed that Claude turns on fast mode without its
  account check under `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC=1`. This
  held with an API key and with a token. The runner sets no
  `CLAUDE_CODE_SKIP_FAST_MODE_ORG_CHECK`. Without the variable, the program
  asked `api.anthropic.com` for the fast mode status of the org. A token
  login then sent no fast fields.
- Probes of 2.1.339 showed the speed fields that
  [claude-speed.ts](sdk-helper/src/providers/claude-speed.ts) reads. Each
  refusal below made the program send the request again at standard
  speed. A rate limit gave the result field `fast_mode_state: "cooldown"`.
  A refusal for no usage credits gave the notification
  `fast-mode-overage-rejected`. On a token login, `rate_limit_event` then
  carried `overageDisabledReason` from the headers of the answer. A refusal
  for another overage reason, for an org without fast mode, or of the fast
  beta gave `fast_mode_state: "off"` with `fast_mode_disabled_reason`.
  2.1.318 gave the same results. No probe showed the notifications
  `fast-mode-cooldown-started` or `fast-mode-fallback-model-rejected`. The
  answers of the real API are unchecked on 2.1.339. The probes got no
  remote feature flags, so a remote flag that turns fast mode off is also
  unchecked.
- Check these fast mode facts again after each update of an agent SDK.
  Use a local capture endpoint.
  [Fast mode](../docs/protocol/fast-mode.md#the-requests-of-the-agents)
  gives the request requirements.

This guide belongs to the [agent runner](README.md).
