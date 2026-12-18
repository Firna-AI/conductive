import type { Recording } from './recorder'
import type { Transcription } from './transcription'

/** What the owner of a draft does for a dictation of that draft. */
interface OwnerParts {
  /** Turns a recording into text, in the org of the draft. */
  transcribe(recording: Recording): Promise<Transcription>
  /**
   * Puts a text at the end of the draft while no composer shows it. A draft
   * that its owner no longer holds takes nothing.
   */
  append(text: string): void
  /**
   * A dictation of the draft starts or ends. Each send of the draft waits
   * while one runs, as for an upload.
   */
  dictating(running: boolean): void
}

/**
 * The draft that a dictation fills. A chat controller makes one for each
 * draft ID, and a New workspace form one for its draft. Dictation compares
 * owners by identity, so two chats whose drafts have equal local IDs never
 * share one. The private field makes the type nominal: no string, and no
 * other object of the same shape, stands in for an owner.
 */
export class DictationOwner {
  readonly #parts: OwnerParts

  constructor(parts: OwnerParts) {
    this.#parts = parts
  }

  transcribe(recording: Recording): Promise<Transcription> {
    return this.#parts.transcribe(recording)
  }

  append(text: string): void {
    this.#parts.append(text)
  }

  dictating(running: boolean): void {
    this.#parts.dictating(running)
  }
}

/**
 * The owners of the drafts of one chat: one for each draft ID, made once
 * and kept for the life of the chat. So the owners of two chats never meet,
 * also for equal IDs.
 */
export function dictationOwners(
  make: (draftId: string) => OwnerParts,
): (draftId: string) => DictationOwner {
  const owners = new Map<string, DictationOwner>()
  return (draftId) => {
    const known = owners.get(draftId)
    if (known) return known
    const owner = new DictationOwner(make(draftId))
    owners.set(draftId, owner)
    return owner
  }
}
