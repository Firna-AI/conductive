# Git asks for a username after a refusal

- **Severity:** Low. **Likelihood:** Common. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-12-15, from branch `calummoore/start-speed-image-keeps-only-the-default-rxc7`, review round 1, the check of finding 3.
- **Location:** `crates/cnd-credential/src/service.rs:62-89` (the refusals of the helper), `crates/cnd-cli/src/sandbox_command.rs:31-36` (the exit of each refusal), `image/github.md` (section "Git credential helper"), and `crates/cnd-credential/README.md`.
- **Reason:** The branch that found it changes no credential code.

- **Terms:**
  - **Credential helper:** `conductive git-credential` in `crates/cnd-credential/`, which the image installs as the credential helper of Git. In `token` mode, the `gh` wrapper reads its output as the token.
  - **Agent turn:** one run of an agent for a message of a member. Each command of the turn has its ID in `CONDUCTIVE_TURN_ID`. The shared Terminal has no turn ID.
- **Background:**
  - Outside an agent turn, the helper refuses a Git `get` request. It writes "Git gets GitHub access in an agent turn. Ask an agent to run this command." and exits with status 1. It writes no `quit=1`.
  - Each refusal path of `service.rs`, such as lines 62, 65, 80, 83, and 89, exits through `sandbox_command.rs:33-36`.
  - `docs/protocol/github-tokens.md`, section "Git and the GitHub CLI", requires that Git shows the reason when it gets no GitHub access.
  - The Workspaces guide tells members to ask the agent to run `git fetch origin --tags` in a private repository, because Git in the Terminal gets no credential.
- **Problem:** After the refusal, Git goes on to its own prompt and asks for a GitHub username in the Terminal. A run of Git 2.43.0 with a helper that fails showed this. With `quit=1` and exit status 1, Git 2.43.0 stopped with `told us to quit`. Without it, Git went on to `could not read Username`, or to the prompt in a terminal.
- **Impact if no action:** A member who runs `git fetch` of a private repository, or `git push` of any repository, in the Terminal gets a username prompt after the message, and can type a password or a token there.
- **Root question:** How can Git stop at the refusal of the helper, with no prompt of its own?
- **Options:**
  - **A.** In `get` mode only, write `quit=1` in the reply of each refusal, so that Git asks no other helper and shows no prompt. Do not write it in `token` mode, because the `gh` wrapper reads that output as the token. Cost: Git adds the line `fatal: credential helper '<helper>' told us to quit` after the message. Update `image/github.md` and `crates/cnd-credential/README.md`. Effort: Small.
  - **B.** Set `GIT_TERMINAL_PROMPT=0` in the environment of the Terminal. It also stops each prompt of Git for other remotes. Effort: Small.
- **Left out:** Git access for the Terminal outside an agent turn, because `plans/follow-ups/terminal-git-push-has-no-credential.md` holds that decision.
- **Wider fix:** A. Each refusal of the helper then ends the request of Git.
- **Previous examples:** None found.
- **Related:**
  - `plans/follow-ups/terminal-git-push-has-no-credential.md`: the same refusal. When that item gives the Terminal Git access, fewer refusals reach a member.
  - `plans/follow-ups/github-token-readable-in-sandbox.md`: the same file, `service.rs`.
- **Recommendation:** A. It fixes the cause in the helper, for each command and each shell.
- **Action:** fix after merge, apply A, because the fix is in the credential helper, which the branch that found it does not change.
