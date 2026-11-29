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
  the header of each diff tab, which opens the file tab in Preview. Left
  out: open a Markdown or HTML file from Changes as a file tab, because
  it hides the diff, which is the purpose of Changes.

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
6. An HTML file in Preview shows its page from the files preview, with
   Reload, Open, and Expand, as its file tab does. The diff tab and the
   file tab of one path share the kept frame of that page. Reason: they
   show the same file on disk.
7. In Preview, the header keeps the changed lines, Copy, and Download of
   the diff tab. Reason: the tab still names a change.
8. The address and the saved view keep the mode, as for a file tab. The
   address of a diff tab in Preview is `files/diff-preview/<path>`. The
   saved view gives a diff tab an optional `mode: 'preview'`. A diff tab
   without it shows Diff. Reason: a tab keeps its mode after a reload and
   in another browser tab. An older app and the previous Worker drop the
   field, so they show Diff, and nothing breaks.

Contract owners:

- [Files and changes](../docs/protocol/workspace-tools.md#files-and-changes).
- [HTML file preview](../docs/protocol/html-file-preview.md).
- The [Files screens README](../src/files/README.md).

## Milestone 1: Mockups

Tags: mockup

Depends on: none

Draw the diff tab with the switch, on desktop and on a phone.

- [ ] Add the switch to `app/files/diff`. It shows only for a Markdown or
      HTML file, so AddressForm.tsx shows no switch.
- [ ] Add `app/files/diff/html`: the diff tab of a changed HTML page in
      Preview, with Reload, Open, Expand, the changed lines, and the
      switch. Add its `diff` variant in Diff.
- [ ] Add `app/files/diff/markdown`: the diff tab of README.md in
      Preview.
- [ ] Describe the new pages in
      `docs/mockups/catalogue-attachments-and-files.md`.
- [ ] Run `npm run mockups:check`. Smoke-test the changed pages in the
      mockup preview.
- [ ] Update the design and the TODOs of this plan for each problem that
      the mockups show.

## Milestone 2: Documentation and protocol

Depends on: 1

State the switch of the diff tab as a requirement, with decision 1 C.

- [ ] Update
      [Files and changes](../docs/protocol/workspace-tools.md#files-and-changes):
      the diff tab of a Markdown or HTML file has a switch between Diff
      and Preview, it opens in Diff, and a deleted file has no switch.
- [ ] Update [HTML file preview](../docs/protocol/html-file-preview.md):
      the diff tab of an HTML file shows the page in Preview with the
      rules of the file tab.
- [ ] Update the guide `src/marketing/docs/files-and-changes.md`. Read
      each public guide in full, and update each sentence that restates a
      changed fact.
- [ ] Read the Terms page in `src/marketing/terms.ts` and the Privacy
      page in `src/marketing/privacy.ts` in full. Update each sentence
      that restates a changed fact. A Terms change also sets its
      effective date.
- [ ] Update `src/files/README.md`, `src/files/file-tabs.md`,
      `src/files/html-page.md`, and `src/files/markdown-preview.md` where
      they describe the diff tab or the HTML page.

## Milestone 3: The mode of a diff tab

Depends on: 2

Give a diff tab its mode in the address and the saved view. The page
still shows only the diff.

- [ ] Add the optional `mode: 'preview'` of a diff tab to `WorkspaceTab`
      in `src/shared/workspace-view.ts`.
- [ ] Keep the mode in the view parser of the Worker,
      `worker/app-api/workspace-view.ts`, with a test.
- [ ] Keep the mode in the view reader of the app,
      `src/chat/api/read-view.ts`, with a test.
- [ ] Read and write `files/diff-preview/<path>` in
      `src/shell/workspace/files/files-address.ts`, with tests.
- [ ] Keep the mode in `useOpenTab` of `files-navigation.ts`, and compare
      the modes of two diff tabs in `equalTabs` of `view-tabs.ts`, as for
      file tabs, with tests.
- [ ] Keep the mode in the development view, `src/files/dev/dev-view.ts`.

## Milestone 4: The switch and Preview of the diff tab

Tags: ui

Depends on: 3

Show the switch and Preview on the diff tab, to the mockups of
Milestone 1.

- [ ] Generalise `ViewSwitch` for the modes of a diff tab.
- [ ] Show the switch on `DiffPage` by design calls 1 and 2.
- [ ] Render the Markdown of the new text in Preview.
- [ ] Give the diff tab of an HTML file its page: let `useHtmlPreview`
      serve a diff tab, and let the kept frames of `page-frames.tsx` keep
      the page of a diff tab too.
- [ ] Split `DiffPage.tsx` so that each file stays under about 200 lines.
- [ ] Add mounted tests: the switch, Markdown Preview, HTML Preview, and
      no switch for a deleted file, for code, and for a dot name.
- [ ] Check the diff tab in a browser on desktop and on a phone. Save the
      screenshots under `.context/diff-tab-preview/`.

## Milestone 5: Verification, commit, review, and pull request

Depends on: every other milestone

- [ ] Run the targeted tests and the complete gate named in `CLAUDE.md`.
- [ ] Commit with Conventional Commits and push the branch.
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
