# Show the hidden lines of a diff

Status: Active. On branch `calummoore/expandable-file-view-eog9`, no pull request yet. The pull request that completes the work deletes this plan, as the `plans` skill says.

The diff tab of a changed file shows only Git's hunks, with a few lines of
context and an `@@` row above each hunk. A member cannot see the lines
above, between, or below the hunks without leaving the diff. Cal asked on
8 December 2026: "for changes should be able to expand lines upwards,
and/or see the full file".

Decision 1, 9 December 2026, Cal chose C: each gap of the diff gets
buttons that show its hidden lines, and one control shows the whole file.
The alternatives were A, only a whole-file control (Medium), and B, only
the gap buttons (Large). C was recommended because Cal asked for both,
GitHub and GitLab give both, and both use one row builder. Left out:
change nothing (fails the goal), a link from a hunk to the file tab (no
change colours, replaces the temporary tab), change colours in the file
tab (needs a second read), a menu of context sizes (a variant of A), more
context from the runner (a wire change for text that the browser already
has), a diff made again in the browser (new dependency, rows can differ
from Git), and two columns side by side (does not show hidden lines, no
room on a phone). The brainstorm notes are in `.context/diff-expand/`.

Decision 2, 10 December 2026, Cal chose A (review finding 1): a diff that
stays on screen while its sandbox stops or starts keeps Expand all and
Collapse, as it keeps Copy and the gap buttons. Only a tab whose content
the state of the sandbox replaces has no Expand all. The alternatives
were B, hide the gap buttons too (Small), C, show only Collapse (Small), D,
A with one job for the placeholder of the page (Small), and E, A with one
protocol rule for every kept tab (Medium). A was recommended because the
control then follows the diff on screen, and without it a reader who
expanded a diff stayed stuck in the whole file after an idle stop. The
follow-up item `plans/follow-ups/kept-diff-loses-expand-all.md` goes with
this answer.

The diff reply already holds `oldContent` and `newContent`, the whole old
and new text. So the change is in the web app only. The runner, the wire
types, the Worker, and the saved workspace view do not change, and older
runners and Mac apps keep working.

Design calls, 9 December 2026, the orchestrator's calls:

1. The diff opens with Git's hunks, as today, so that the default view
   stays short.
2. A gap is the run of unchanged lines that the patch leaves out: above
   the first hunk, between two hunks, or below the last hunk. The gaps
   come from the hunk headers and the line count of the new text.
3. Each press on a gap button shows 20 more lines, up or down. A gap of
   20 lines or fewer has one "Show all" button. The gap above the first
   hunk only expands up, toward the hunk, and the gap below the last hunk
   only expands down. GitHub and GitLab use the same step.
4. The `@@` row keeps its text and gets the buttons of its gap. The row
   goes when its whole gap shows. The gap below the last hunk gets its
   own row with its buttons.
5. One control in the page header shows every line of the file, "Expand
   all". When every gap shows, it reads "Collapse" and returns to Git's
   hunks.
6. The shown lines of a tab live in the files store beside its kept scroll
   offset, so that a tab switch restores both. A new diff reply keeps the
   shown ranges when they still fit the new gaps.
7. After a press on a gap button, up or down, the pressed row keeps its
   place on the screen. The call first named only up. Milestone 1 showed
   that the lines of down go above the row, so down moves the row too.
   Call changed on 9 December 2026.
   `useKeptScroll` owns the scroll of the box, so the change goes there:
   a press holds the row through the hook, which ends a wait for the kept
   offset at once, then scrolls by the distance that the row moved and
   keeps the new offset. Since review finding 9, on 9 December 2026, a
   click no longer ends a wait on its own.
8. The texts split only at line feeds, as `parse-patch.ts` does, with a
   trailing carriage return removed from each line.
9. An added, deleted, or binary file, a type change, and a diff without
   hunks get no buttons and no Expand all.
10. No windowing and no new line limit, as in the file tab. The read
    limit of a diff already bounds the text.
11. The buttons are labelled buttons, at least 40 px tall on a phone.
    Select all and copy leave them out, as they leave out the line numbers.
12. The shown lines are unchanged lines, with old and new line numbers and
    the syntax colours that the view already computes for both texts.

Mockup calls, 9 December 2026, from Milestone 1:

13. The gap buttons are the shared icon buttons, side by side in the two
    line-number columns and the sign column of the row, so the `@@` text
    lines up with the code. They are 26 px high on desktop and 40 px on a
    phone. The icons are "arrow down from line" for down, "arrow up from
    line" for up, and "unfold vertical" for Show all.
14. The spoken names are "Show 20 more lines down", "Show 20 more lines
    up", and "Show all N lines", or "Show 1 more line". Down shows lines
    under the hunk above, and up shows lines over the hunk below. With
    both buttons, down comes first.
15. Expand all and Collapse are a plain labelled button after the changed
    lines in the header, with the icons "unfold vertical" and "fold
    vertical". A phone shows the icon alone, with the same spoken name, so
    the path keeps its room. The header of a page that waits for its
    sandbox has no Expand all. Changed by decision 2: a page that keeps
    its diff while the sandbox does not run keeps Expand all and Collapse.
16. A hunk that starts at the first line has an empty gap above it. Its
    `@@` row stays, without buttons, as Git shows it, also when the whole
    file shows. An added file is such a hunk.

Implementation calls, 9 December 2026, from Milestone 3:

17. A tab keeps its shown lines as runs of old line numbers, for the
    whole file. The runner reads the old text at the comparison base, so
    an edit of an agent changes only the new text, and an old line number
    names the same line in each new diff. In each gap of a new diff, the
    kept run that holds its first line shows as down lines, and the kept
    run that holds its last line as up lines, each clamped to the gap.
    After Expand all, every line of each new diff shows until Collapse.
    The call first anchored the lines on the new line numbers of the gap
    edges, so an edit above a gap hid its shown lines. Call changed on 9
    December 2026, after review finding 8.
18. The view shows gap buttons only when the gaps and the rows of the
    hunks rebuild the old and the new text exactly, in order, and each
    line of a gap is the same in both texts. Otherwise it shows only the
    hunks of Git, so a shown line is never a wrong line.
19. Show all of the gap above the first hunk shows the lines from below,
    as up does. Show all of another gap shows them from above.
20. The files store keeps the shown lines only inside the kept-scroll
    context of a desktop tab, as it keeps the scroll offset. A phone page
    keeps them while it shows.
21. When the box cannot scroll far enough, such as a short diff, the
    pressed row moves by the rest of the distance.

Contract owners:

- [Workspace tools](../docs/protocol/workspace-tools.md#files-and-changes)
  and its page
  [Hidden lines of a diff](../docs/protocol/diff-hidden-lines.md), which
  holds the requirements of this plan. The requirements went to a new page
  because "Files and changes" was at the length target of a protocol doc.
- The [Files README](../src/files/README.md) and
  [Files screens](../src/files/screens.md).

## Milestone 1: Mockups

Tags: mockup

Depends on: none

The diff mockup gains the gap buttons, the expanded lines, and the header
control, on desktop and on a phone.

- [x] Draw the gap buttons on the `@@` rows and below the last hunk in the
      mockup `DiffView` of `docs/mockups/src/components/files/`.
- [x] Add variants of `app/files/diff`: some lines shown in a gap, and the
      whole file shown, with "Collapse" in the header.
- [x] Update `docs/mockups/catalogue-attachments-and-files.md` and the
      component catalogue entry of `DiffView`.
- [x] Run `npm run mockups:check`. Smoke-test the changed pages.
- [x] Update the design and the TODOs of this plan for each problem that the
      mockups show.

## Milestone 2: Documentation and protocol

Depends on: 1

- [x] Update `docs/protocol/workspace-tools.md`, "Files and changes", with
      the gap buttons and Expand all, with a status line that links
      Milestone 3. The requirements are on the new linked page
      `docs/protocol/diff-hidden-lines.md`, which has the status line, and
      `docs/architecture/protocol-docs-workspaces.md` lists it.
- [x] Read the public guides in `src/marketing/docs/` and the legal pages.
      Update each sentence that restates the diff view. No sentence became
      wrong, so none changed.
- [x] Move the update of `src/files/README.md` and `src/files/screens.md`
      to Milestone 3. A README describes the code that exists, with no
      plan link or status line, as the `documentation` skill says.

## Milestone 3: Show the hidden lines in the app

Tags: ui

Depends on: 2

- [x] Read the hunk lengths and build the gaps from the patch and the
      texts, with unit tests.
- [x] Keep the shown ranges of each diff tab in the files store, beside
      the kept scroll offset.
- [x] Draw the gap buttons and the shown lines in `DiffView`, with their
      syntax colours, as design calls 13, 14, and 16 and the mockup
      `DiffView` in `docs/mockups/src/components/files/` give.
- [x] Add Expand all and Collapse to the diff page header, as design call
      15 gives.
- [x] Keep the pressed row in place after a press on up or down.
- [x] Add DOM tests for the buttons, Expand all, Collapse, and the kept
      state across a tab switch.
- [x] Update `src/files/README.md`, its summary and "Kept scroll
      offsets", and `src/files/screens.md`, `DiffPage`, with the gap
      buttons, Expand all, and the kept shown lines.
- [x] Add the gap buttons and Expand all to "Inspect changes" of the
      public guide `src/marketing/docs/files-and-changes.md`, by the rules
      of `docs/protocol/website-docs.md`.
- [x] Remove the status line of Milestone 3 from
      `docs/protocol/diff-hidden-lines.md`.
- [x] Check the diff tab in a browser on the Files development page, on
      desktop and on a phone width. Save screenshots under
      `.context/diff-hidden-lines/`.

## Milestone 4: Verification, commit, review, and pull request

Depends on: every other milestone

- [x] Run the targeted tests and `npm run check`.
      Log: `.context/diff-hidden-lines/gate.log`.
- [x] Commit with Conventional Commits and push the branch.
- [x] Review the complete local diff against `origin/main` with the
      `implementation-review` skill after the push. Report the findings,
      then apply the fix rule: fix the `fix now` findings, record
      follow-up items under `plans/follow-ups/` for the rest, re-review
      once, and report.
      Two rounds ran. Findings 2 to 6, 8, and 9 are fixed. Findings 1
      and 7 wait for the user. The findings file is
      `.context/reviews/calummoore/expandable-file-view-eog9/findings.md`.
- [ ] Delete this plan when the `plans` skill says, under "Deleting the
      plan".
- [ ] Open the pull request. Its description gives the decisions and the
      design calls of this plan with their dates, a permalink to this plan,
      and the follow-up items that the change adds.
