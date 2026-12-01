# Rename a secret

Status: Active. On branch `calummoore/update-secret-name-14cj`, no pull request yet. The pull request that completes the work deletes this plan, as the `plans` skill says.

The Secrets tab of the org settings holds named values that agents use in
one command at a time. Today a secret can change its description and its
value through Replace, but not its name. To get a new name, a member must
delete the secret, which ends each of its grants, and add it again with
its value. A member who is not an admin cannot reveal the value to type
it again. This change lets the Replace form also change the name. The
secret keeps its ID, its value, its grants, its mark for all agents, and
its reveal records. The old name stops working at once. The change does
not redirect or keep the old name, and it adds no record of renames.

Contract owners:

- [Secrets](../docs/protocol/secrets.md).
- [Secret variables](../docs/protocol/secret-variables.md).
- The [secrets README of the Worker](../worker/secrets/README.md).
- The [secrets mockup catalogue](../docs/mockups/catalogue-secrets.md).

## Decisions

### 1. How a secret rename works

Answered by Cal on 1 December 2026: **A**.

- **Root question:** How does a member change the name of a secret, and
  what happens to each use of the old name?
- **Options:**
  - **A.** Chosen. Rename in place, through an optional new name in the
    Replace form and its request. The Worker refuses a name that another
    secret of the org has, or a new name with characters that a new name
    cannot use. The old name stops working at once. A run with the old
    name then becomes a request for a value, as after a Delete. No
    migration and no runner change.
  - **B.** Rejected. A, plus a table of old names. A run with an old name
    gets "OLD is now NEW. Run again with NEW." It needs a migration and a
    new run refusal. It best protects automation prompts that hold an old
    name.
  - **C.** Rejected. A, plus old names that stay as aliases and still
    serve runs. It needs a migration and rules for the end of an alias
    and for Add on an alias name.
- **Left out:** A copy of the secret and its grants to a new name,
  because the copied grants name members who never approved the new
  secret. A display label beside a fixed name, because agents use the
  fixed name. Change nothing, because Delete ends the grants and members
  cannot reveal the value. Runs by secret ID, because older tools in the
  sandboxes need the name.
- **Reason:** A keeps the value and every grant with no migration and no
  runner change. An old name fails safe, as after a Delete.
- **Previous record:** decision 5 A+B of
  [PR #453](https://github.com/Firna-AI/conductive/pull/453), 17 November
  2026, kept existing names with no rename when new names got the
  character rule. The protocol doc then recorded a rename as rejected. Its reason, that grants use the names, does not match the schema.
  Grants use the secret ID. This decision replaces that rejection.

## Design

My calls, 1 December 2026, each marked as my call:

- **Rights:** the rename right is the Replace right: the member who added
  the secret, or an admin. Reason: Replace already lets these people
  change the value and the description that agents read. My call.
- **Name rule:** the new name follows
  [New names](../docs/protocol/secret-variables.md#new-names). The Worker
  removes the white space at both ends first, as Add secret does. A name
  equal to the current name is no change, so an older name with other
  characters still saves its description and value. My call.
- **Taken name:** the Worker refuses a name that another secret of the
  org has with `409 secret_name_exists`, the code of Add secret, and
  changes nothing. The form shows the refusal under the name. My call.
- **Request:** `ReplaceSecretRequest` in `src/shared/secrets.ts` gets an
  optional `name`. The response stays `SecretResponse`. The previous
  Worker ignores `name`. The app shows an error when the returned secret
  keeps the old name. Older Mac apps send no `name`. My call.
- **Open requests:** a request keeps the names and the secret IDs that it
  stored. A run finds secrets by name, so after a rename the waiting call
  gets "The secret changed. Run the command again to request access.", as
  after other changes. The card and the late notice keep the old name.
  Reason: no new code path, and the agent learns the new name from
  `list_secrets`. My call.
- **Run values:** a run matches each stored ciphertext row by secret ID,
  not by name (`worker/secrets/run-values.ts:75`). Then a rename during a
  run does not give "reply not valid". My call.
- **Running sessions:** they get no notice, as after a Delete. My call.
- **Reveal records:** old records keep the old name. A rename alone keeps
  the last reveal, as a change of description does. My call.
- **Form:** the Replace form gets a Name field first, filled with the
  current name. Its hint says that commands with the old name stop
  working. The action keeps the word Replace. Its accessible label names
  the name, the description, and the value. No confirmation step,
  because a member can rename the secret back. My call.

## Milestone 1: Mockups

Tags: mockup

Depends on: none

The Replace form of the Secrets tab gets a Name field. Its variants show
an older name and a taken name.

- [ ] Add the Name field to `ReplaceForm` in
      `docs/mockups/src/components/secrets/SecretForms.tsx`, with its hint.
      Update the accessible label of Replace in `SecretRow.tsx`.
- [ ] Update the `replace` entry and its `invalid-name` variant: the form
      holds the current name, Cloudflare (read-only) for the variant, with
      no error. Rewrite their descriptions and rationales.
- [ ] Add a `taken-name` variant of `replace`: Cal renamed VERCEL_TOKEN to
      PROD_DATABASE_URL, and the refusal shows under the name.
- [ ] Update `docs/mockups/catalogue-secrets.md` and the design page of
      the secrets if it describes the Replace form.
- [ ] Run `npm run mockups:check`. Smoke-test the changed pages.
- [ ] Update the design and the TODOs of this plan for each problem that
      the mockups show.

## Milestone 2: Documentation and protocol

Depends on: 1

- [ ] Update [New names](../docs/protocol/secret-variables.md#new-names):
      a rename applies the rule to a new name, and the rejection of a
      rename goes.
- [ ] Update [Rights](../docs/protocol/secrets.md#rights) and
      [The Secrets tab](../docs/protocol/secrets.md#the-secrets-tab):
      Replace takes a new name. The old name stops working, and grants
      stay with the secret.
- [ ] Read `src/marketing/terms.ts`, `src/marketing/privacy.ts`, and each
      guide in `src/marketing/docs/` in full. Update each sentence that
      restates a changed fact. Set the Terms date if the Terms change.
- [ ] Update `worker/secrets/README.md`.

## Milestone 3: Worker rename

Depends on: 2

- [ ] Add the optional `name` to `ReplaceSecretRequest`.
- [ ] Read `name` in the PATCH route of `worker/app-api/secrets.ts`. Trim
      it, skip it when it equals the current name, and check it with
      `requireSecretName`.
- [ ] Set the name in `replaceSecret` of `worker/secrets/writes.ts`. Turn a
      taken name into `409 secret_name_exists` with no change.
- [ ] Match ciphertext rows by secret ID in `worker/secrets/run-values.ts`.
- [ ] Add Worker tests: a rename by the creator and by an admin, a refusal
      for another member, a taken name, an invalid new name, an older name
      kept with a new description, a grant that serves the new name, and a
      run with the old name that becomes a request.

## Milestone 4: Replace form

Tags: ui

Depends on: 1, 3

- [ ] Add the Name field to `ReplaceSecretForm` in
      `src/shell/settings/SecretForms.tsx`, as the mockup shows. Show the
      name refusals under it, as Add secret does.
- [ ] Show an error when the returned secret keeps the old name.
- [ ] Update the accessible label of Replace in `SecretRow.tsx`.
- [ ] Add app tests for a rename, a taken name, and an unchanged name.
- [ ] Check the form in a browser and save a screenshot under
      `.context/secret-rename/`.

## Milestone 5: Verification, commit, review, and pull request

Depends on: every other milestone

- [ ] Run the targeted tests and `npm run check`.
- [ ] Commit with Conventional Commits and push the branch.
- [ ] Review the complete local diff against `origin/main` with the
      `implementation-review` skill after the push. Report the findings,
      then apply the fix rule: fix the `fix now` findings, record
      follow-up items under `plans/follow-ups/` for the rest, re-review
      once, and report.
- [ ] Delete this plan when the `plans` skill says, under "Deleting the
      plan".
- [ ] Open the pull request. Its description gives the decisions and the
      design calls of this plan with their dates, a permalink to this plan,
      and the follow-up items that the change adds.

## Post-merge follow-up (non-blocking)

- [ ] Rename a test secret on `conductive.build`. Check that a granted
      session runs it under the new name.
