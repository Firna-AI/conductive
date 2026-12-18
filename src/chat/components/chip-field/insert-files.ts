import {
  $createTextNode,
  $getCollapsedCaretRange,
  $getRoot,
  $getSelection,
  $isDecoratorNode,
  $isElementNode,
  $isLineBreakNode,
  $isRangeSelection,
  $isTextNode,
  $setSelectionFromCaretRange,
  type LexicalEditor,
  type LexicalNode,
  type RangeSelection,
} from 'lexical'
import { $createAttachedFileNode } from './attached-file-node'
import { $createFileMentionNode } from './file-mention-nodes'
import { $caretAtPoint, type FieldPoint } from './point-caret'
import {
  endsInWord,
  spacedText,
  startsWithWord,
  type TextSides,
} from './spaced-text'

/**
 * The caret of the field, or the end of its text when it has none. When the
 * caret selects text, the caret stands where the browser draws it, at the
 * focus of the selection, and the selected text stays.
 */
function $caretOrEnd(): RangeSelection {
  const selection = $getSelection()
  if (!$isRangeSelection(selection)) return $getRoot().selectEnd()
  const { key, offset, type } = selection.focus
  selection.anchor.set(key, offset, type)
  return selection
}

/** The text of a node that follows a place, or nothing for a chip or the end. */
function textOf(node: LexicalNode | null): string {
  if ($isLineBreakNode(node)) return '\n'
  return $isTextNode(node) ? node.getTextContent() : ''
}

/** Whether a space or a line break follows a caret. */
function $spaceFollows(caret: RangeSelection): boolean {
  const { anchor } = caret
  const node = anchor.getNode()
  let after = ''
  if ($isTextNode(node)) {
    after = node.getTextContent().slice(anchor.offset)
    if (after === '') after = textOf(node.getNextSibling())
  } else if ($isElementNode(node)) {
    after = textOf(node.getChildAtIndex(anchor.offset))
  }
  return /^\s/.test(after)
}

/**
 * Puts the chips at the caret in their order, each with a space after it, as
 * after a pick of the list of `@`. The last chip gets no space when one
 * follows already. The caret then stands after the last new chip.
 */
function $insertChips(
  caret: RangeSelection,
  chips: readonly LexicalNode[],
): void {
  const spaced = $spaceFollows(caret)
  const nodes = chips.flatMap((chip, index): LexicalNode[] => {
    const last = index === chips.length - 1
    return last && spaced ? [chip] : [chip, $createTextNode(' ')]
  })
  caret.insertNodes(nodes)
}

/**
 * Puts a chip of each file at the place under a point over the text, else at
 * the caret, else at the end: in the order of `ids`, each with a space after
 * it, as after a pick of the list of `@`. The last chip gets no space when
 * one follows already. The caret then stands after the last new chip.
 */
export function $insertFiles(
  editor: LexicalEditor,
  ids: readonly string[],
  point: FieldPoint | undefined,
): void {
  const at = point ? $caretAtPoint(editor, point) : null
  const caret = at
    ? $setSelectionFromCaretRange($getCollapsedCaretRange(at))
    : $caretOrEnd()
  $insertChips(
    caret,
    ids.map((id) => $createAttachedFileNode(id)),
  )
}

/**
 * Puts the chip of a mention, such as `@src/lib/`, at the caret, else at
 * the end, with a space after it unless one follows already, as a pick of
 * the list of `@` does. The caret then stands after the chip and its space.
 */
export function $insertMention(source: string): void {
  $insertChips($caretOrEnd(), [$createFileMentionNode(source)])
}

/** The text beside a caret, and whether a chip stands there. */
interface Side {
  text: string
  chip: boolean
}

/** The side of a node beside a caret. A line break reads as a new line. */
function sideOf(node: LexicalNode | null): Side {
  return { text: textOf(node), chip: $isDecoratorNode(node) }
}

/** What stands beside a collapsed caret, as `TextSides` says. */
function $sidesOf(caret: RangeSelection): TextSides {
  const { anchor } = caret
  const node = anchor.getNode()
  let before = sideOf(null)
  let after = sideOf(null)
  if ($isTextNode(node)) {
    const text = node.getTextContent()
    before =
      anchor.offset > 0
        ? { text: text.slice(0, anchor.offset), chip: false }
        : sideOf(node.getPreviousSibling())
    after =
      anchor.offset < text.length
        ? { text: text.slice(anchor.offset), chip: false }
        : sideOf(node.getNextSibling())
  } else if ($isElementNode(node)) {
    if (anchor.offset > 0)
      before = sideOf(node.getChildAtIndex(anchor.offset - 1))
    after = sideOf(node.getChildAtIndex(anchor.offset))
  }
  return {
    joinsBefore: before.chip || endsInWord(before.text),
    joinsAfter: after.chip || startsWithWord(after.text),
  }
}

/**
 * Puts a plain text at the caret, else at the end, as a paste does: it
 * takes the place of a selected text, and the caret then stands after it.
 * It gets one space where it would join the text beside it, as
 * `spacedText` says. `toNodes` turns the spaced text into the nodes of the
 * field. An update outside an event of the field, such as at the answer of
 * a request, keeps the caret of the last change of the field while the
 * caret of the page stands outside it.
 */
export function $insertText(
  text: string,
  toNodes: (text: string) => LexicalNode[],
): void {
  const selection = $getSelection()
  const caret = $isRangeSelection(selection)
    ? selection
    : $getRoot().selectEnd()
  if (!caret.isCollapsed()) caret.removeText()
  caret.insertNodes(toNodes(spacedText(text, $sidesOf(caret))))
}
