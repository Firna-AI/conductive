# The page of an HTML file

This guide belongs to [the Files screens](README.md). It gives the file tab
and the diff tab of an HTML file, a name that ends with `.html` or `.htm`
in any case, as
[HTML file preview](../../docs/protocol/html-file-preview.md) says.

The file tab of an HTML file has the switch of a Markdown tab, and it
starts in Preview. A tab that opens at lines shows Source, as the address
names it. Source shows the text with line numbers and the syntax colours
of HTML. Preview shows the page, as `app/files/html` of the mockups draws
it.

- The shell gives the page through the `htmlPreview` prop, as it gives
  the row menu and the placeholder. Its type, `HtmlPreview` of
  `page/html-preview.ts`, holds the `view` to draw, the `open` link, a
  `reload`, an `expand`, and a stable `show`. The page calls `show` from a
  layout effect while it shows the Preview of the file, and the result
  when it stops. So the shell opens the files preview only while the page
  shows it, and the Files code sends no preview request. `useHtmlPage` of
  `page/use-html-page.tsx` gives the file page and the diff page the page,
  its actions, and its show.
- The view is the wait, the page in its frame, a failed open, or the
  notice of older software. `page/HtmlPagePreview.tsx` draws each one with
  the shared parts and words: the look of the launch page with
  the logo tile and "Opening preview", the failure of a Preview tab with
  Try again, and the notice of `htmlPreviewCopy` with no button.
- The header keeps Download and Copy. While the page opens or shows, it
  adds Reload before Copy, with Expand and the `open` link while the shell
  gives them. A narrow page, such as a phone, moves them to a second line
  of the header, at its end.
- The page renders the `frame` of a `page` view only while it shows that
  view. So a frame starts only for a file whose page may show, never for
  Source, a dot file, or a label that hides a secret value or is not known
  yet.
- With `kept`, the `frame` of a `page` view draws nothing in place: it puts
  the page into the frames that the shell keeps under the page, loaded
  while another tab shows. The page still renders it, and keeps only its
  header, so the kept frame gets the room.
- The page has no read limit. The page still reads the file for Copy,
  Download, and Source. A read that finds no file shows its error in place
  of the page, and every other read keeps the page.
- A label that hides a secret value, or that no record gives yet, shows
  the source with no switch, and never the page: the address of the page
  holds the real path, as `tabHidesSecret` of `model/file-labels.ts` says.
- A size error of the file or diff read that gives the label of the path
  records it, as a reply does. So a file over the read limit that no list
  names shows its page in the file tab and the diff tab. A size error with
  no label, such as from an older Worker, records none.
- A dot file, an HTML file whose own name starts with a dot, shows the
  source with no switch, and never the page, because the files preview
  serves no dot file. `showsAsPage` of `code/file-kind.ts` gives the rule.
- Without `htmlPreview`, an HTML file shows its source with no switch.

The diff tab of an HTML file whose file tab has Preview has the switch
between Preview and Diff, and it opens in Diff, as
[The screens](screens.md) says for `DiffPage`. Diff shows the unified diff
with the syntax colours of HTML. Preview shows the page, as
`app/files/diff/html` of the mockups draws it.

- The shell gives the diff tab its page as an `HtmlPreview` too. Each
  bullet above holds for it, with Diff in place of Source.
- The file tab and the diff tab of one path share one kept frame. So a
  change from one tab to the other keeps the page as the member left it.
- In Preview, the header adds the actions of the page before the changed
  lines, Copy, and the switch.
- The diff tab reads its diff in place of the file, for Copy and Diff.
  The page has no read limit, so a diff over the read limit shows its
  error only in Diff.
- A deleted file has no switch, so its diff tab never shows the page. A
  binary diff keeps the switch and the page, because the page does not
  use the text of the diff.
- While the diff read of a path that Changes leaves out runs, its diff tab
  shows no switch and starts no page, because only the diff reply tells
  whether the file is deleted. A path that Changes lists starts its page
  at once.

[The tabs of HTML files](../shell/workspace/html-tabs.md) gives how the
shell opens and keeps the files preview. `page/HtmlPreview.mounted.test.tsx`
and `page/HtmlPageStates.mounted.test.tsx` check the page of the file tab,
and `page/DiffHtmlPreview.mounted.test.tsx` the page of the diff tab, with
a preview that stands in for the shell.
