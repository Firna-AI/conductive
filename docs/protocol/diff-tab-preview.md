# Preview in the diff tab

This page belongs to [Files and changes](workspace-tools.md#files-and-changes).
It holds the requirements and the decisions in force for the switch
between Preview and Diff in the diff tab of a changed file. It covers
which diff tabs have the switch, the open of a diff tab, what Preview
shows, and the mode in the address and the saved view.
[The diff tab of an HTML file](html-file-preview.md#the-diff-tab-of-an-html-file)
states the page of an HTML file in Preview.
[Keep a tab](temporary-tabs.md#keep-a-tab) states that the switch keeps
the state of the tab. The terms are those of the
[architecture doc](../architecture.md#terms). A decision number names a
dated record, as [Decision numbers](../architecture.md#decision-numbers)
says. A diff tab preview decision number names a decision of the change
that adds Preview to the diff tab of a Markdown or HTML file. The
[mockup catalogue](../mockups/catalogue-attachments-and-files.md) draws
the diff tab in Preview at `app/files/diff/markdown` and
`app/files/diff/html`, and a diff tab with no switch at `app/files/diff`.

## The switch

- The diff tab of a Markdown file, and of an HTML file that has Preview,
  has a switch between Preview and Diff (diff tab preview decision 1 C,
  29 November 2026).
  [The tab of an HTML file](html-file-preview.md#the-tab-of-an-html-file)
  states which HTML file has Preview.
- Reason: members do not find the preview in All files. With the switch, a
  member who reviews a change, such as a page that an agent wrote, sees
  the file rendered from Changes.
- An action in the header of each diff tab that opens the file tab in
  Preview was not chosen. A press in Changes that opens a Markdown or HTML
  file as a file tab was rejected, because it hides the diff, which is the
  purpose of Changes.
- The switch has the look and the place of the switch of a file tab, with
  the icons of Preview and Diff. Preview comes first, as on a file tab.
- A narrow header, such as on a phone, shows the changed lines in neither
  mode. There the icon of Diff in the switch tells the diff tab from the
  file tab. Reason: the narrow header keeps its room for the path.
- The diff tab of a deleted file has no switch, because Preview has no
  file to show.
- A binary diff has no switch, because it has no text to render.
- A diff tab without the switch shows Diff, also when its address names
  Preview.

## The open

- A diff tab opens in Diff, also from Changes. Reason: Changes exists to
  review a change.
- A press on the row of Changes whose diff tab shows keeps the mode of
  that tab, as a press on the row of All files whose file tab shows does.
  Reason: a press on the row of the open tab must not change its view.

## Preview

- Preview shows what the file tab shows in Preview.
- For a Markdown file, Preview renders the file as the file tab reads it,
  with the rules of the Markdown preview in
  [Files and changes](workspace-tools.md#files-and-changes). The error of
  the diff comes first, so a diff over the read limit shows the same error
  in both modes.
- For an HTML file, Preview shows the page of the file, as
  [The diff tab of an HTML file](html-file-preview.md#the-diff-tab-of-an-html-file)
  says.
- In Preview, the header keeps the changed lines, Copy, and Download of
  the diff tab. Reason: the tab still names a change.

## The mode

- The address and the saved view keep the mode of a diff tab, Preview or
  Diff. So the tab keeps its mode after a reload and in another browser
  tab.
- The address of a diff tab in Preview is `files/diff-preview/<path>`
  after the address of the workspace. In Diff, it is `files/diff/<path>`.
- The saved view gives a diff tab in Preview `mode: 'preview'`. A diff tab
  without a mode shows Diff.
- Reason: an older app and the previous Worker drop the mode, so they show
  Diff, and they refuse no view.
