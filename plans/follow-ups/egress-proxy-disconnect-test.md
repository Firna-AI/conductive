# No test of a proxy caller disconnect

- **Severity:** Medium. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-12-05, from branch `calummoore/openai-image-generation-limitation-3c36`, a problem outside the scope that the check of review finding 7 found.
- **Location:** the `close` handler of the response in `createEgressServer` at `tools/chatgpt-egress/egress-server.ts:183`, and `tools/chatgpt-egress/egress-server.test.ts`.
- **Reason:** The proxy and its tests predate the image call, and the branch changed neither file.

- **Terms:**
  - **Egress proxy:** the Node HTTP server in `tools/chatgpt-egress/egress-server.ts`. It runs in the container of the egress Worker, and it sends the `chatgpt.com` requests of the main Worker to OpenAI.
  - **Egress Worker:** the Worker `conductive-chatgpt-egress` in `worker/chatgpt-egress/`, which forwards each request to the proxy in its container.
- **Background:**
  - When an agent or an image call ends its request, the request to OpenAI must end too, also before the response headers. "Streams" in `docs/protocol/model-gateway-requests.md` and "The upstream" in `docs/protocol/image-calls.md` state this.
  - For a ChatGPT login, the cancel goes from the main Worker through the egress Worker and its Durable Object to the proxy. `worker/chatgpt-egress/runtime-abort.test.ts` tests the part in the egress Worker. A test caller stands in for the main Worker, and a loopback HTTP server stands in for the proxy.
  - In the proxy, a handler on the `close` event of the response destroys the request to OpenAI. It acts when the caller closes before the answer ends.
  - `tools/chatgpt-egress/egress-server.test.ts` has five tests: a missing secret, an origin outside `chatgpt.com`, the forwarded headers, the drain, and an answer that OpenAI ends early.
- **Problem:** No test disconnects the caller of the proxy. On 2026-12-05, all five tests still passed with the `close` handler removed from a copy of `egress-server.ts`.
- **Impact if no action:** A change can stop the proxy from ending its OpenAI call while every test passes. OpenAI then keeps working for an agent or an image call that ended.
- **Root question:** Which test shows that the proxy ends its OpenAI call when its caller disconnects?
- **Options:**
  - **A.** Add a test to `egress-server.test.ts`. A fake upstream takes the request and never answers. The caller sends a request, then destroys its socket before the response headers. The test waits until the upstream request closes. Cost: it tests the proxy alone, not the forwards before it. Effort: Small.
  - **B.** Run the real proxy in `worker/chatgpt-egress/runtime-abort.test.ts` in place of the loopback server, with a fake upstream behind it. One test then covers the forwards of the egress Worker and the proxy. Cost: a slower test with more setup. The request must carry a `chatgpt.com` origin, and the proxy needs the `upstream` option for its fake upstream. Effort: Medium.
- **Left out:** A check on a deployment: it needs a deployment and its logs, and it does not guard later changes. Only two test levels can reach the handler, so the item has two options.
- **Wider fix:** None. The `testing` skill already asks for a test of each behaviour at the boundary that owns it. The workflow `Mutation report` in `.github/workflows/mutation.yml` detects the class: it reports each mutant that no test catches on the changed lines of a pull request, with no gate.
- **Previous examples:** On 2026-12-05, a review of the image call branch found that the cancel test of the egress Worker stopped at a fake service binding. That branch added the runtime test. `plans/follow-ups/gateway-mid-stream-failure-test.md` records another missing failure test in the same chain of requests.
- **Related:**
  - `plans/follow-ups/egress-request-signal-passthrough.md`: the step before in the same cancel, the forwards of the egress Worker.
  - `plans/follow-ups/image-tool-docs-over-length.md`: its option B moves the section "Streams" of `docs/protocol/model-gateway-requests.md`, which this item cites, to a new page. The branch that applies B must point this item to that page.
- **Recommendation:** A. It tests the handler at the boundary that owns it, with the fixtures that the file already has.
- **Action:** fix after merge, apply A, because the proxy predates the image call, and the forwards that the branch changed have their own runtime test.
