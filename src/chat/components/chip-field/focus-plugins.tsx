import { useEffect, useImperativeHandle, type Ref, type RefObject } from 'react'
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext'
import {
  $getRoot,
  $getSelection,
  $setSelection,
  COMMAND_PRIORITY_LOW,
  FOCUS_COMMAND,
  HISTORY_PUSH_TAG,
  mergeRegister,
  SKIP_DOM_SELECTION_TAG,
  type LexicalEditor,
} from 'lexical'
import { mentionText } from '../../../shared/mention-text'
import {
  findMentioned,
  type MentionTarget,
} from '../../mentions/MentionsContext'
import { heldFile } from './attached-files'
import type { DropCaretControl } from './drop-caret'
import { focusField, isFocused, releasePageCaret } from './field-focus'
import { $pastedNodes } from './field-nodes'
import { $insertFiles, $insertMention, $insertText } from './insert-files'
import { useFieldSources } from './mention-plugins'
import type { FieldPoint } from './point-caret'
import { useLatest } from './use-latest'

/**
 * The handle of the field, for the composer that holds it. A point is a
 * point of the page, as `clientX` and `clientY` of a pointer event give it.
 */
export interface FieldHandle {
  /** Puts the focus in the field, with the caret where it was or at the end. */
  focus(): void
  /**
   * Puts a chip of each file of the draft into the text: at the place under
   * `point` when the point is over the text, else at the caret, else at the
   * end. The chips go in the order of `ids`, each with a space after it, as
   * one step of undo. The caret then stands after the last new chip, and the
   * field takes the focus. A file that the draft does not hold gets no chip,
   * so the files of `ids` must be in the draft at the call. A field that
   * takes no change puts no chip. The drop caret goes in each case.
   */
  insertFiles(ids: readonly string[], point?: FieldPoint): void
  /**
   * Puts the chip of a file or a folder at the caret, else at the end, with
   * a space after it unless one follows, as one step of undo, as a pick from
   * the list of `@` does. With `focus`, the field takes the focus, and the
   * caret stands after the chip. Without it, a field without the focus
   * keeps no caret. Else a later change of the editor would put the caret of
   * the page into the field, and a browser such as Chrome gives the field
   * the focus then. A later focus puts the caret at the end. An entry that
   * the list does not offer gets no chip, and neither does a field that
   * takes no change or no mention.
   */
  insertMention(target: MentionTarget, focus: boolean): void
  /**
   * Puts plain text at the caret that the field kept, else at the end, as a
   * paste of plain text does, such as the text of a dictation: it takes the
   * place of a selected text, each workspace link of it becomes a chip, and
   * it is one step of undo. It gets one space where it would join a word or
   * a punctuation mark before it, or a word after it, as `spacedText` says.
   * It never becomes an attached file, also when it is long. With `focus`,
   * the field takes the focus, and the caret stands after the text. Without
   * it, a field without the focus keeps no caret, as after `insertMention`.
   * It says whether the field took the text. A field that takes no change
   * takes none.
   */
  insertText(text: string, focus: boolean): boolean
  /**
   * Draws the drop caret at the place under `point` while files hover over
   * the text, and hides it while the point is elsewhere. The caret and the
   * selection of the field do not change. A field that takes no change draws
   * no drop caret.
   */
  showDropCaret(point: FieldPoint): void
  /** Hides the drop caret, such as when the drag leaves, ends, or drops. */
  clearDropCaret(): void
}

/** The handle of the field, as `FieldHandle` says. */
export function HandlePlugin(props: {
  handle?: Ref<FieldHandle>
  dropCaret: RefObject<DropCaretControl | null>
}) {
  const [editor] = useLexicalComposerContext()
  const sources = useLatest(useFieldSources())
  const { dropCaret } = props
  useImperativeHandle(
    props.handle,
    () => ({
      focus: () => focusField(editor),
      insertFiles: (ids, point) => {
        dropCaret.current?.clear()
        if (!editor.isEditable()) return
        const { files } = sources.current
        const held = ids.filter((id) => heldFile(files, id))
        if (held.length === 0) return
        editor.update(() => $insertFiles(editor, held, point), {
          discrete: true,
          tag: HISTORY_PUSH_TAG,
        })
        focusField(editor)
      },
      insertMention: ({ path, folder }, focus) => {
        const offered = sources.current.tree
        if (!editor.isEditable() || !offered) return
        if (!findMentioned(offered, path, folder)) return
        insertAtCaret(editor, focus, () =>
          $insertMention(mentionText(path, folder)),
        )
      },
      insertText: (text, focus) => {
        if (!editor.isEditable()) return false
        insertAtCaret(editor, focus, () =>
          $insertText(text, (spaced) => $pastedNodes(spaced, sources.current)),
        )
        return true
      },
      showDropCaret: (point) => {
        if (editor.isEditable()) dropCaret.current?.show(point)
        else dropCaret.current?.clear()
      },
      clearDropCaret: () => dropCaret.current?.clear(),
    }),
    [editor, sources, dropCaret],
  )
  return null
}

/**
 * Makes one change at the caret as its own step of undo. With `focus`, the
 * field then takes the focus, with the caret after the change. Without it,
 * a field without the focus keeps no caret, and the caret of the page
 * leaves it, as `insertMention` says.
 */
function insertAtCaret(
  editor: LexicalEditor,
  focus: boolean,
  insert: () => void,
): void {
  const caret = focus || isFocused(editor)
  editor.update(
    () => {
      insert()
      if (!caret) $setSelection(null)
    },
    {
      discrete: true,
      tag: caret
        ? [HISTORY_PUSH_TAG]
        : [HISTORY_PUSH_TAG, SKIP_DOM_SELECTION_TAG],
    },
  )
  if (focus) focusField(editor)
  else releasePageCaret(editor)
}

/**
 * Puts the caret where it was, or at the end of the text, each time that
 * the field takes the focus without a press of the pointer, such as from
 * Tab. So a kept draft shows with the caret at its end. A browser puts the
 * caret of an editable element at its start instead. A press places the
 * caret where it lands, and an edit keeps the caret where the user puts it.
 *
 * "Where it was" is the caret of the last committed state of the editor.
 * Chrome puts its own caret at the start before the focus event, and a
 * field without a caret of its own reads that caret into the selection of
 * the update of the focus. So that selection cannot say where the caret was.
 */
export function CaretAtEndPlugin() {
  const [editor] = useLexicalComposerContext()
  useEffect(() => {
    let pressed = false
    let current: HTMLElement | null = null
    // A press that moves the focus into the field places its own caret.
    const press = (event: PointerEvent) => {
      const root = event.currentTarget
      pressed =
        root instanceof Element &&
        !root.contains(root.ownerDocument.activeElement)
    }
    return mergeRegister(
      editor.registerRootListener((root, previous) => {
        previous?.removeEventListener('pointerdown', press)
        root?.addEventListener('pointerdown', press)
        current = root
      }),
      () => current?.removeEventListener('pointerdown', press),
      editor.registerCommand(
        FOCUS_COMMAND,
        () => {
          if (pressed) {
            pressed = false
            return false
          }
          const last = editor.getEditorState().read(() => $getSelection())
          if (last !== null) $setSelection(last.clone())
          else $getRoot().selectEnd()
          return false
        },
        COMMAND_PRIORITY_LOW,
      ),
    )
  }, [editor])
  return null
}
