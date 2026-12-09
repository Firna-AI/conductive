# The secret promise omits the exact-copy limit

- **Severity:** Medium. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Needs decision.
- **Added:** 2026-12-09, from the finding check of review finding 8 of branch `calummoore/move-mockup-rationale-into-descriptions-psci`, which moved the mockup rationales into the descriptions.
- **Location:** `docs/protocol/secrets.md:76-78`, `src/ui/components/secrets/secretsCopy.ts:37`.
- **Reason:** Both texts were on `main` before that branch, and the change of the tab text changes words that users read about a security filter.

- **Terms:**
  - **Secret:** a value that a member of the org stores, which a command of an agent can read from its environment when a grant allows the run. Every member adds secrets (`docs/protocol/secrets.md:123-124`).
  - **Grant:** the approval that lets the runs of a session or of a workspace use a secret, as the Grants section of `docs/protocol/secrets.md` says.
  - **Exact-copy filter:** the step of the workspace tools and the chat that hides each exact copy of a secret value in the output that the agent or a member reads.
- **Background:** `docs/protocol/secrets.md:76-78` says: "The agent and the model see the names of the secrets and their variable names, never a value." The Risks section of the same doc, at `:256-259`, says that the tools and the chat hide only exact copies, so the agent can read a changed or encoded value, and its model provider then gets it. The intro of the Secrets tab, `src/ui/components/secrets/secretsCopy.ts:37`, tells the user that "the chat hides its value", while `docs/protocol/secret-requests.md:282-283` says that a changed or encoded value still shows. The branch in **Added** fixed the same overstatement in two mockup descriptions.
- **Problem:** The requirement line of the protocol doc and the intro of the Secrets tab promise more than the exact-copy filter does.
- **Impact if no action:** A user or an agent can rely on the promise and put a secret into output in a changed form, and the value then reaches the agent and its model provider.
- **Root question:** How do the protocol doc and the Secrets tab state what the exact-copy filter hides?
- **Options:**
  - **A.** Limit both texts to what the tools and the filter do: the tools give the agent the names, never a value, and the filter hides each exact copy of a value. The legal pages and the guides already state this limit (`src/marketing/privacy.ts:202-208`, `src/marketing/docs/security.md:339-341`), and their sentences on secret names (`src/marketing/terms-org.ts:120-125`, `src/marketing/docs/security.md:321`) agree with A. So A probably changes no legal text, but `AGENTS.md` still asks for a full read of both legal pages and the guides in the same change. Effort: Small.
  - **B.** Change only the protocol line, and keep the words of the tab. The tab then promises more than the doc. Effort: Small.
- **Left out:** A filter that also hides changed or encoded values: no filter can find each form of a value, so the doc rejects the claim in its Risks section.
- **Wider fix:** None. The documentation skill already asks each text to match the behaviour.
- **Previous examples:** The branch in **Added** fixed the same overstatement in `docs/mockups/src/entries/app/secret-requests/index.mockup.tsx` and `docs/mockups/src/entries/app/org-settings/secrets/index.mockup.tsx`.
- **Related:**
  - `plans/follow-ups/agent-tool-text-skips-secret-mask.md`: text of a tool message reaches the chat with no filter, so the words "the filter hides each exact copy" still promise too much until that item is fixed.
  - `plans/follow-ups/stale-mockup-texts.md`: it lists the same claim in `docs/mockups/design-secrets.md:16-17`, so one branch can do both.
  - `plans/follow-ups/mockup-description-rule-audit.md`: it comes from the same review round, and its pass checks secret claims against the line that A changes.
- **Recommendation:** A. Both texts then promise what the filter does, as the Risks section already says.
- **Action:** decide after merge, because option A changes words that users read about a security filter, and the user approves such a change of meaning.
