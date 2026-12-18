import { literalText } from '../../app/draft-marks'
import { sessionState } from './chat-snapshot'
import type { ChatContext } from './context'
import { holderOf } from './drafts'
import { setDraftText } from './message-actions'

/**
 * Puts the text of a dictation at the end of its draft while no composer
 * shows the draft, such as after a switch of session tab during its
 * recording. The draft finds its session by its identity, also after a
 * move. The text is literal text of the draft, as `draft-marks.ts` says. A
 * draft that the chat no longer holds, such as one of an earlier run, takes
 * nothing.
 */
export function appendDictation(
  context: ChatContext,
  draftId: string,
  text: string,
): void {
  if (!context.live()) return
  const holder = holderOf(context.store.get(), draftId)
  if (holder === null) return
  const { draft } = sessionState(context.store.get(), holder)
  setDraftText(context, holder, draft.text + literalText(text))
}
