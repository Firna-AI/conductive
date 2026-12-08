# Preview in the diff tab

Status: Active. On branch `calummoore/html-preview-issue-0s6p`, no pull request yet. The pull request that completes the work deletes this plan, as the `plans` skill says.

A press on a file in Changes opens its diff tab. A diff tab shows only the
unified diff. Only the file tab of a Markdown or HTML file has the switch
between Preview and Source. So a member who reviews a changed HTML page,
such as a mockup that an agent wrote, cannot see the page from Changes. On
29 November 2026 Cal asked why `docs/mockups/index.html` did not preview
from Changes.

This change adds a switch between Preview and Diff to the diff tab of a
Markdown or HTML file. Preview shows what the file tab shows in Preview:
the rendered Markdown, or the page of the HTML file in its frame. The
change does not show the old version of a file rendered, and it does not
compare two rendered versions.

## Decisions

- **Item 1, the diff tab gives no way to open the preview: C**, a switch
  between Diff and Preview on the diff tab of a Markdown or HTML file
  (Cal, 29 November 2026). Not chosen: A, change nothing, because members
  do not find the preview in All files. B, an "Open the file" action in
  the header of each diff tab, which opens the file tab in Preview, and so
  a second tab for one change. Left
  out: open a Markdown or HTML file from Changes as a file tab, because
  it hides the diff, which is the purpose of Changes.

- **Review item 1, the HTML page starts before the binary reply: F**,
  drop the binary rule for Markdown and HTML (Cal, 1 December 2026). The
  diff tab of a Markdown file, and of an HTML file that has Preview, has
  the switch unless the file is deleted, as its file tab does. A file that
  is not text shows in Preview what its file tab shows. Not chosen: A and
  B, wait for the diff reply, because each open in Preview waits. D, drop
  the rule for HTML only, because the rule has no reason for Markdown
  either since Markdown Preview reads the file. E, keep the rule and
  remember the last reply, because it keeps a rule without a reason.
  This replaces design call 11.
- **Review item 2, size errors carry no label or file state: F** (Cal,
  1 December 2026). Every size error of the file route and the diff route
  carries the filtered label of its path, and the size error of the diff
  route says whether the current file exists. A missing field means
  unknown, so older runners and Workers keep today's behaviour. Not
  chosen: A, change nothing. B, the diff route only. D, a Worker-only file
  state from a second runner read. This replaces the direct fix of review
  finding 2 (a second file read in the app).
- **Review item 3, Markdown diff Preview shows the size error: G** (Cal,
  1 December 2026). Markdown Preview shows the result of its own file
  read, also when the diff is over the read limit: the rendered file when
  it fits, else the error of the file read. Diff keeps the size error. Not
  chosen: A, change nothing. This changes design call 5.

- **Review item 4, a size error label loses to an old list label: D now,
  F after the merge** (Cal, 8 December 2026). On the file tab and the
  diff tab, a size error label that hides a secret value replaces a plain
  list label. Every other case keeps today's order. Not chosen now: A,
  the same priority as a successful read, because it can show a value that
  a list label hides. B, one label rule for every screen, and F, the masked
  label on the kept list record, stay for after the merge in
  `plans/follow-ups/diff-size-error-label-priority.md`. E, a list reread
  after each start, is in `plans/follow-ups/list-labels-after-new-start.md`.
- **Review item 5, a third fix round for the small findings: B** (Cal,
  8 December 2026). The third fix round also fixes review findings 12,
  13, and 14: the stale mockup rationale, the label sentences of the
  protocol docs, and the tests of each error case.

## Design calls

Each call below is my call, of 29 November 2026.

1. The switch shows on the diff tab of each file whose file tab has the
   switch: a Markdown file, and an HTML file that the file tab can
   preview. So an HTML file with a dot name, or with a label that hides a
   secret value, gets no switch. Reason: the existing rules of
   [HTML file preview](../docs/protocol/html-file-preview.md) settle which
   HTML file can show its page.
2. A deleted file gets no switch. Reason: Preview has no file to show.
3. A diff tab opens in Diff, also from Changes. Reason: Changes exists to
   review a change, and this keeps the behaviour of today.
4. The switch has the look and the place of the file tab switch, with the
   icons of Preview and Diff. Preview comes first, as on the file tab.
5. Markdown in Preview renders the new text of the diff reply. So Preview
   needs no second read, and a diff over the read limit shows the same
   error in both modes.
   Changed on 30 November 2026 after review finding 6: Preview reads the
   file as the file tab does, because Git's stored form differs from the
   file for filters and links.
6. An HTML file in Preview shows its page from the files preview, with
   Reload, Open, and Expand, as its file tab does. The diff tab and the
   file tab of one path share the kept frame of that page. Reason: they
   show the same file on disk.
7. In Preview, the header keeps the changed lines, Copy, and Download of
   the diff tab. Reason: the tab still names a change. A header 480 px
   wide or less drops the changed lines in both modes, as it does today.
   There the icon of Diff in the switch tells the diff tab from the file
   tab. Reason: the narrow header keeps its room for the path. This is
   item 1 A of the mockup review of 29 November 2026.
9. Diff shows the syntax colours of the file, also for HTML, as the diff
   of any other file does.
10. Expand of an HTML diff tab opens the large window of its page, and
    Close shows the diff tab in Preview again
    (`app/tools/preview-expanded`, variant `diff-html`). This is item 2 B
    of the mockup review of 29 November 2026.
11. A binary diff gets no switch. Reason: it has no text to render.
    Replaced on 1 December 2026 by review item 1 F.
12. A press on the row of Changes whose diff tab shows keeps the mode of
    that tab, as a row of All files keeps the mode of its file tab.
    Reason: a press on the row of the open tab must not change its view.
13. The decision of this change is named "diff tab preview decision" in
    the docs and the mockups. The rules of the diff tab get their own
    protocol page, `docs/protocol/diff-tab-preview.md`, because
    `workspace-tools.md` passed its length target.
8. The address and the saved view keep the mode, as for a file tab. The
   address of a diff tab in Preview is `files/diff-preview/<path>`. The
   saved view gives a diff tab an optional `mode: 'preview'`. A diff tab
   without it shows Diff. Reason: a tab keeps its mode after a reload and
   in another browser tab. An older app and the previous Worker drop the
   field, so they show Diff, and nothing breaks.

14. A path that Changes leaves out waits once for its first diff reply
    before the switch, the file read, or the page starts. A later read
    after a failure does not bring the wait back, so the switch does not
    flicker. Call of 1 December 2026 (review item 1 F).
15. A failed diff read ends the wait and counts as "not deleted", unless
    a size error says that the current file is gone. Call of 1 December
    2026.
16. While a placeholder shows, the deletion fact and a Markdown file read
    that Preview already shows stay, as the file tab keeps its file. Call
    of 1 December 2026.
17. Markdown Preview starts the file read at once for a listed path, but
    shows it only after the diff reply, so that other diff errors show
    first. Call of 1 December 2026.
18. In Preview, the header keeps the Download of the diff tab. The binary
    notice in the body offers Download from the file read, as the file
    tab does. Call of 1 December 2026.

Contract owners:

- [Files and changes](../docs/protocol/workspace-tools.md#files-and-changes).
- [Preview in the diff tab](../docs/protocol/diff-tab-preview.md).
- [HTML file preview](../docs/protocol/html-file-preview.md).
- The [Files screens README](../src/files/README.md).

## Milestone 1: Mockups

Tags: mockup

Depends on: none

Draw the diff tab with the switch, on desktop and on a phone.

- [x] Add the switch to `app/files/diff`. It shows only for a Markdown or
      HTML file, so AddressForm.tsx shows no switch.
- [x] Add `app/files/diff/html`: the diff tab of a changed HTML page in
      Preview, with Reload, Open, Expand, the changed lines, and the
      switch. Add its `diff` variant in Diff.
- [x] Add `app/files/diff/markdown`: the diff tab of README.md in
      Preview.
- [x] Describe the new pages in
      `docs/mockups/catalogue-attachments-and-files.md`.
- [x] Run `npm run mockups:check`. Smoke-test the changed pages in the
      mockup preview.
- [x] Add the `diff-html` variant of `app/tools/preview-expanded`, which
      Expand of `app/files/diff/html` opens (design call 10).
- [x] Update the design and the TODOs of this plan for each problem that
      the mockups show. The screenshots are under
      `.context/diff-tab-preview/mockups/`.

## Milestone 2: Documentation and protocol

Depends on: 1

State the switch of the diff tab as a requirement, with decision 1 C.

- [x] Update
      [Files and changes](../docs/protocol/workspace-tools.md#files-and-changes):
      the diff tab of a Markdown or HTML file has a switch between Diff
      and Preview, it opens in Diff, and a deleted file has no switch.
- [x] Update [HTML file preview](../docs/protocol/html-file-preview.md):
      the diff tab of an HTML file shows the page in Preview with the
      rules of the file tab.
- [x] Update the guide `src/marketing/docs/files-and-changes.md`. Read
      each public guide in full, and update each sentence that restates a
      changed fact.
- [x] Read the Terms page in `src/marketing/terms.ts` and the Privacy
      page in `src/marketing/privacy.ts` in full. Update each sentence
      that restates a changed fact. A Terms change also sets its
      effective date.
- [x] Update `src/files/README.md`, `src/files/file-tabs.md`,
      `src/files/html-page.md`, and `src/files/markdown-preview.md` where
      they describe the diff tab or the HTML page.
- [x] Move the rules of the diff tab into the new protocol page
      `docs/protocol/diff-tab-preview.md`, list it in
      `docs/architecture/protocol-docs-workspaces.md`, and name the
      decision "diff tab preview decision" (design call 13).
- [x] State design calls 11 and 12 in the protocol page.
- [x] Update `docs/protocol/temporary-tabs.md`,
      `src/shell/workspace/screen-parts.md`, and
      `src/shell/workspace/html-tabs.md` where they name only the file tab.

## Milestone 3: The mode of a diff tab

Depends on: 2

Give a diff tab its mode in the address and the saved view. The page
still shows only the diff.

- [x] Add the optional `mode: 'preview'` of a diff tab to `WorkspaceTab`
      in `src/shared/workspace-view.ts`.
- [x] Keep the mode in the view parser of the Worker,
      `worker/app-api/workspace-view.ts`, with a test.
- [x] Keep the mode in the view reader of the app,
      `src/chat/api/read-view.ts`, with a test.
- [x] Read and write `files/diff-preview/<path>` in
      `src/shell/workspace/files/files-address.ts`, with tests.
- [x] Keep the mode in `useOpenTab` of `files-navigation.ts`, and compare
      the modes of two diff tabs in `equalTabs` of `view-tabs.ts`, as for
      file tabs, with tests.
- [x] Keep the mode in the development view, `src/files/dev/dev-view.ts`.
- [x] Keep the mode of the open diff tab in the links of the rows of
      Changes, as All files does for a file tab (design call 12).

## Milestone 4: The switch and Preview of the diff tab

Tags: ui

Depends on: 3

Show the switch and Preview on the diff tab, to the mockups of
Milestone 1.

- [x] Generalise `ViewSwitch` for the modes of a diff tab.
- [x] Show the switch on `DiffPage` by design calls 1 and 2.
- [x] Render the Markdown of the new text in Preview.
- [x] Give the diff tab of an HTML file its page: let `useHtmlPreview`
      serve a diff tab, and let the kept frames of `page-frames.tsx` keep
      the page of a diff tab too.
- [x] Split `DiffPage.tsx` so that each file stays under about 200 lines.
- [x] Add mounted tests: the switch, Markdown Preview, HTML Preview, and
      no switch for a deleted file, for code, and for a dot name.
- [x] Check the diff tab in a browser on desktop and on a phone. Save the
      screenshots under `.context/diff-tab-preview/`.

## Milestone 6: Size errors carry the label and the file state

Depends on: none

Review item 2 F. Backend and wire only, with the protocol text of the
size errors.

- [x] The runner adds whether the current file exists to the size error
      of a diff read, in `crates/cnd-runner-interface/` and
      `crates/cnd-runner/`, with tests. Regenerate `src/shared/generated/`.
- [x] The Worker adds the filtered label of the request path to every
      size error of the file route and the diff route, and passes the
      file state of the diff route, with tests. A missing runner field
      stays missing.
- [x] The app reads both optional fields into the `too-large` error of
      `src/files/api/files-errors.ts`, with tests.
- [x] State the fields in the protocol docs of the file and diff routes.

## Milestone 7: Preview rules of the diff tab after the review

Tags: ui

Depends on: 6

Review items 1 F and 3 G, and the use of the facts of Milestone 6.

- [x] Drop the binary rule: one eligibility state decides the switch, the
      Markdown file read, and the page. Only the deletion of a path that
      Changes leaves out waits for the reply.
- [x] Markdown Preview shows the result of its file read also when the
      diff is over the read limit.
- [x] A size error with a label records the label for every tab of the
      path, and a diff size error that says the file is gone counts as a
      deletion. So a large HTML file outside the lists gets Preview in its
      file tab and its diff tab.
- [x] Update `docs/protocol/diff-tab-preview.md`,
      `docs/protocol/html-file-preview.md`, the Files READMEs, and the
      guide, and read the legal pages.
- [x] Mounted tests for each rule, each failed once on purpose and run 10
      times.
- [x] Delete the follow-up items that this milestone and Milestone 6 fix:
      `diff-preview-before-binary-reply.md`, `size-error-label-wider-fix.md`,
      `diff-markdown-preview-over-limit.md`, and
      `diff-size-error-preview-facts.md`.

## Milestone 5: Verification, commit, review, and pull request

Depends on: every other milestone

- [x] Run the targeted tests and the complete gate named in `CLAUDE.md`.
- [x] Commit with Conventional Commits and push the branch.
- [ ] Review the complete local diff against `origin/main` with the
      `implementation-review` skill after the push. Report the findings,
      then apply the fix rule: fix the `fix now` findings, record
      follow-up items under `plans/follow-ups/` for the rest, re-review
      once, and report.
- [ ] Delete this plan when the `plans` skill says, under "Deleting the
      plan".
- [ ] Open the pull request. Its description gives the decisions and the
      design calls of this plan with their dates, a permalink to this
      plan, and the follow-up items that the change adds.
