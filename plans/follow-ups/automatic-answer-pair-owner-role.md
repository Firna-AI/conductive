# An automatic socket answer can cross socket roles

- **Severity:** Medium. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Needs decision.
- **Added:** 2026-12-01, the blocked wider fix of finding 1 of round 1 of the review of branch `calummoore/sandbox-concurrency-x8vk`, option F of its check.
- **Location:** `WorkspaceSockets` in `worker/native-sockets.ts:75`, and its call of `acceptWebSocket` at line 93. `configureHeartbeat` in `worker/devices/native-sockets.ts:96-103` sets the pair of the Mac broker.
- **Reason:** the fix adds a new rejection, and the always-on rules reserve each new rejection for the user.

- **Source:** Review. **Category:** Code structure.
- **Terms:**
  - **Automatic answer pair:** a request frame and a response frame that the Cloudflare platform answers by itself on every hibernation socket of one Durable Object, set with `setWebSocketAutoResponse`.
  - **Hibernation socket:** a WebSocket that a Durable Object accepts with `acceptWebSocket`, so that the object can sleep while the socket stays open.
  - **Socket role:** the kind of a socket of the `Workspace` class, one of a browser tab, the runner of the sandbox, and a Mac device, which `acceptWebSocket` stores as a tag.
  - **Mac broker object:** the object of the `Workspace` class that holds the Mac device sockets of one member, apart from each workspace object.
  - **Tab check:** the frame `{"type":"browser.ping"}` that a tab sends on its event socket, which the tab role answers in its message handler.
- **Background:** One `Workspace` class serves each workspace object and each Mac broker object, as `worker/workspace-object-connections.md` says. An object has at most one automatic answer pair. The runner protocol requires a token check before each runner frame, as `docs/protocol/operator-actions.md:76-78` says. Today only a Mac broker object sets a pair, and it holds no runner socket.
- **Problem:** Nothing in the code stops a later change from setting a pair on an object that also holds sockets of another role. The first version of the tab check on branch `calummoore/sandbox-concurrency-x8vk` did this, so a runner frame with the exact check text got an answer before its token check.
- **Impact if no action:** A later pair can again let one socket role get an answer that bypasses the checks of its own role. Severity Medium, not High: in the known case the answer was a fixed public text, and the 15-second runner access check still closed a revoked socket.
- **Root question:** How does the code keep an automatic answer to the one socket role that it is meant for?
- **Options:**
  - **A.** Change nothing. `worker/workspace-object-connections.md` says that only a verified Mac broker object sets a pair. Two tests assert that a workspace object has no pair: `worker/chat/runner-native-access.test.ts:52` and `worker/chat/browser-native-check.test.ts`. They catch a pair only in their own fixtures. Effort: Small.
  - **B.** Let `WorkspaceSockets` make each call of `setWebSocketAutoResponse`, with the role that the pair is for. It reads the roles of the object with `getWebSockets(role)`, from the tags of `acceptWebSocket`. It refuses the pair, with a warning, while the object holds a socket of another role, and it refuses a socket of another role while a pair is set. `WorkspaceSockets` has no unit test, so its test needs a native fixture with a tab socket and a runner socket in one object. Effort: Small.
- **Left out:** A role filter of the platform does not exist. Separate objects for each role are a large change of the event order and the access checks, and B prevents the class at a lower cost. A runner socket without hibernation breaks the choice of the user on 9 November 2026 to hibernate the runner sockets.
- **Wider fix:** B. It keeps each pair to one role in the only code that accepts sockets.
- **Previous examples:** Commit `247c772af` kept the Mac pair to the Mac broker object, and `worker/chat/runner-native-access.test.ts` checks that the runner authorizes the same text as an ordinary frame. The first version of the tab check on branch `calummoore/sandbox-concurrency-x8vk` crossed the roles.
- **Related:** `plans/follow-ups/verify-deployed-hibernation-compatibility.md`: the same files and the same rule for the Mac pair. Its deployed steps run the code that B changes, so run them again after B.
- **Recommendation:** B. Two changes met this class, and B removes it for a small cost.
- **Action:** ask the user, because B adds a new rejection, which the always-on rules reserve for the user.
