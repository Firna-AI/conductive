import { withDictatedEnd } from '../dictation/draft-end'
import { sessionState } from './chat-snapshot'
import type { ChatContext } from './context'
import { changeDraft, holderOf } from './drafts'
import { setDraftText } from './message-actions'

/**
 * Puts the text of a dictation at the end of its draft while no composer
 * shows the draft, such as after a switch of session tab during its
 * recording. The draft finds its session by its identity, also after a
 * move. The text goes in as `withDictatedEnd` says. Each send of the draft
 * waits while its dictation runs, so the text never comes after a send of
 * its draft. A draft that the chat no longer holds, such as one of an
 * earlier run, takes nothing.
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
  setDraftText(context, holder, withDictatedEnd(draft.text, text))
}

/**
 * Marks whether a dictation of a draft runs, in the session that holds the
 * draft now, so each send of the draft waits meanwhile, as `Draft` says.
 */
export function setDraftDictating(
  context: ChatContext,
  draftId: string,
  running: boolean,
): void {
  changeDraft(context, draftId, (draft) =>
    draft.dictating === running ? draft : { ...draft, dictating: running },
  )
}
