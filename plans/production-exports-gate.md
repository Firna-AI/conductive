# A gate step for production exports that only tests use

Status: Active. On branch `calummoore/retarget-gate-step-for-test-only-exports-6u4o`, no pull request yet. The branch targets `calummoore/change-base-branch-e2ho` (#722). The pull request that completes the work deletes this plan, as the `plans` skill says.

`npm run exports:check` runs Knip in its default mode. That mode reads the
tests, so a production export that only a test imports counts as used, and
the gate passes. The follow-up item
`plans/follow-ups/test-only-exports-pass-gate.md` records the case of
`writeWorkspaceTarget` on #722 and the options.

User decision, 7 December 2026: Cal chose option **B** of that item ("fix
with recommended"). B adds `npm run exports:production`, which runs
`knip --production`, marks the production patterns of `knip.jsonc` with
`!`, clears the current reports, and adds the command to `check:static`.
Option A, the same command outside the gate, was rejected, because nothing
makes anyone run it. The choice also approves the new gate step.

The change does not cover class members. `classMembers` stays out of the
`include` list of `knip.jsonc`, as the item says.

## Design calls

Each call is mine, made on 7 December 2026.

1. **Production means non-test code, without the dev pages.** The
   production patterns leave out the tests, the test helpers, the dev
   pages under `src/**/dev/`, the Playwright tests of the Mac app, and the
   marketing picture tool. The dev pages and the picture tool run on fake
   backends, as the tests do. The mockups, the Mac app, the runner helper,
   and the other tools stay production code. Reason: an export that only a
   fake backend uses has the same risk as one that only a test uses.
2. **Test file names follow the conventions that are already in use.**
   The production patterns leave out `*.test.*`, `test-*`, `*-test-*`,
   `*.test-*`, `test-support/`, and `worker/**/fake-*.ts`. These names
   cover `*-test-kit.ts` and `*-test-support.ts`. `tsconfig.worker.json`
   already treats `worker/**/fake-*.ts` as test code. A test helper with
   another name gets a new name: `-kit` becomes `-test-kit`, and other
   files get `.test-support` before the extension.
   `recorded-webhooks.ts` became `recorded-test-webhooks.ts`, so that one
   test file stays under 300 lines. Reason: few renames, and one rule for
   each new helper.
3. **A kept export carries a JSDoc `@internal` tag with its reason.**
   Knip skips such an export only in production mode. The default mode
   still reports it when no file imports it. Rejected:
   `ignoreExportsUsedInFile`, because it also weakens the default mode for
   every export. Rejected: `ignoreIssues` by file, because it hides each
   later export of the file. The repository already uses `@public` with a
   reason in the same way.
4. **A file that only a build config or a kept feature imports leaves the
   production `project` patterns, with a comment.** In production mode,
   Knip leaves out the plugin configs, such as `vite.config.ts` and
   `astro.config.ts`, so the files that they import look unused. The
   default mode still reads those files. Rejected: `ignoreFiles`, because
   the default mode then prints a configuration hint for each such file.
5. **Dead exports go, with their tests.** Each deletion follows the dead
   code rule of the `git-commit` skill. The searches go under
   `.context/production-exports-gate/`.
6. **A test helper that a production file exports moves to a test file
   when it writes state, and keeps an `@internal` tag otherwise.** A
   writer such as `registerCreationAttempt` lets tests set up state through
   a path that production does not run, which is the class of
   `writeWorkspaceTarget`. A reader or a value that tests read through the
   product code is safe to keep.

## Milestone 1: Documentation

Depends on: none

- [x] Name `npm run exports:check` and `npm run exports:production` in the
      Commands section of `AGENTS.md`, and in the command table of
      `README.md`.
- [x] Update each `README.md` and guide that names a renamed file or a
      deleted export.

## Milestone 2: The production command

Depends on: 1

- [x] Mark the production `entry` and `project` patterns of `knip.jsonc`
      with `!`, and leave out the test names of design call 2.
- [x] Add `npm run exports:production`.

## Milestone 3: Clear the reports

Depends on: 2

- [x] Rename the test helpers whose names no pattern covers.
- [x] Delete the dead exports and their tests: `clearCodexCredentials`,
      `orgForShortcut`, `windowLayoutModifiers`, and the re-export of
      `IMAGE_POLL_MS`.
- [x] Move the test-only writers to test files: `registerCreationAttempt`,
      `insertSourceJob`, and `updateShellWorkspace`.
- [x] Give each other reported export an `@internal` tag with its reason.
- [x] Leave the files that only build configs or kept features import out
      of the production `project` patterns, with a comment.
- [x] `npm run exports:production` and `npm run exports:check` pass.

## Milestone 4: The gate step

Depends on: 3

- [x] Add `npm run exports:production` to `check:static`, after
      `npm run exports:check`.
- [x] Measure the time that the step adds. Save the measure under
      `.context/production-exports-gate/`. The measure is in `timing.txt`.

## Milestone 5: Verification, commit, review, and pull request

Depends on: every other milestone

- [ ] Run the targeted tests, the Rust-free static gate
      `npm run check:static`, and let CI run the complete gate.
- [x] Delete `plans/follow-ups/test-only-exports-pass-gate.md` and each
      link to it.
- [ ] Commit with Conventional Commits and push the branch.
- [ ] Review the complete local diff against
      `origin/calummoore/change-base-branch-e2ho` with the
      `implementation-review` skill after the push. Apply the fix rule,
      re-review once, and report.
- [ ] Delete this plan when the `plans` skill says, under "Deleting the
      plan".
- [ ] Merge `origin/calummoore/change-base-branch-e2ho`, then open the pull
      request into that branch. Its description gives the decision and the
      design calls of this plan with their dates, a permalink to this plan,
      and the follow-up items that the change adds.
