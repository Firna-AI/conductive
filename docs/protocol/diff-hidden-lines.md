# Hidden lines of a diff

Status: the gap buttons, the shown lines, and Expand all of this page are not built yet. [Milestone 3 of the hidden-lines plan](../../plans/diff-hidden-lines.md#milestone-3-show-the-hidden-lines-in-the-app) builds them.

This page belongs to [Files and changes](workspace-tools.md#files-and-changes).
It states how a diff tab shows the unchanged lines that the patch of Git
leaves out. Files and changes states how a diff tab opens, its syntax
colours, its read, and select all.

The terms are those of the [architecture doc](../architecture.md#terms). A
hidden-lines decision number names a decision of the change that shows the
hidden lines of a diff. The
[mockup catalogue](../mockups/catalogue-attachments-and-files.md) draws the
gap buttons at `app/files/diff`, some shown lines at
`app/files/diff/some-lines`, and the whole file at
`app/files/diff/whole-file`.

## Gaps

- A diff tab opens with the hunks of Git, each with its `@@` row above it.
  Reason: the first view of a diff stays short.
- A gap is a run of unchanged lines that the patch leaves out. A gap can
  be above the first hunk, between two hunks, or below the last hunk.
- Each gap has buttons that show its hidden lines. The header of the tab
  has Expand all, which shows every line of the file (hidden-lines decision
  1 C, 9 December 2026).
- Reason: Cal asked for both, and GitHub and GitLab give both. Only a
  whole-file control and only the gap buttons were rejected, because each
  gives half of the request. A link from a hunk to the file tab was
  rejected, because the file tab shows no change colours. Two columns side
  by side were rejected, because they show no hidden lines and have no room
  on a phone.
- An added file, a deleted file, a binary file, a change of type, and a
  diff with no hunks have no gap buttons and no Expand all.
- A hunk that starts at the first line of the file has no gap above it.
  Its `@@` row stays, with no buttons, also when the whole file shows. The
  hunk of an added file is such a hunk.

## The gap buttons

- The buttons of a gap are on the `@@` row of the hunk under the gap. The
  row keeps its text. The gap below the last hunk has its own row, under
  that hunk.
- Down shows the next 20 hidden lines under the hunk above the gap. Up
  shows the next 20 hidden lines over the hunk below the gap. A gap between
  two hunks has both buttons, with down first.
- The gap above the first hunk has only up. The gap below the last hunk has
  only down.
- When 20 or fewer lines of a gap stay hidden, the gap has one button that
  shows them all, in place of up and down.
- The buttons are icon buttons with spoken names: "Show 20 more lines
  down", "Show 20 more lines up", and "Show all N lines", or "Show 1 more
  line" for one hidden line.
- On a phone, each button is at least 40 px tall.
- When every line of a gap shows, the row of the gap goes.
- After a press on a gap button, the pressed row keeps its place on the screen, for up and for down.
- Select all and a copy leave out the buttons and their rows, as they leave
  out the line numbers.

## Expand all

- Expand all shows every hidden line of the diff. When every gap shows, the
  control reads Collapse. Collapse hides the shown lines again, and the tab
  shows the hunks of Git.
- On a phone, the control shows its icon alone, with the same spoken name.
  Reason: the path in the header keeps its room.
- While the tab waits for its sandbox, the header has no Expand all.

## The shown lines

- A shown line is an unchanged line, with its old and its new line number
  and the syntax colours of the file.
- The shown lines come from the old and the new text of the file, which
  the read of the diff already gives. The tab reads nothing more for them,
  and the runner messages do not change.
- Reason: the browser already has the whole text. More context from the
  runner was rejected, because it changes the wire for text that the
  browser has. A diff that the browser makes again was rejected, because
  its rows can differ from the rows of Git.
- The text splits into lines only at line feeds. A carriage return at the
  end of a line does not show.
- The tab sets no limit of its own on the shown lines. The read limit of
  the diff bounds the text.
- A diff tab keeps its shown lines with its scroll place while another tab
  or workspace shows, as [The tab row](tab-row.md) says. A reload or a close
  forgets them, and the tab opens with the hunks of Git again. The saved
  view of the workspace does not keep them.
- When the diff changes while the tab is open, the tab keeps the shown
  lines that still fit the gaps of the new diff. The other gaps hide their
  lines.
