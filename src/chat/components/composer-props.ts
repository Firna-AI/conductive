import type { AgentModel } from '../../shared/generated/AgentModel'
import type { Agent } from '../../shared/generated/Agent'
import type { AgentChoice } from '../../shared/generated/AgentChoice'
import type { IntakeRefusals } from '../../app/draft-files'
import type { SessionLogin } from '../../ui/components/chat/SessionLogin'
import type { DictationOwner } from '../dictation/dictation-owner'
import type { Draft, MentionRequest } from '../state/chat-snapshot'
import type { FieldFiles } from './chip-field/attached-files'
import type { ComposerTool } from './ComposerTools'
import type { ComposerFocus } from './composer-requests'

/** The props of the message box of the chat, as `Composer` says. */
export interface ComposerProps {
  draft: Draft
  /**
   * The attached files of the draft, which the chips in its text show, as
   * `FieldFiles` says. The source follows the identity of the draft, so keep
   * one for each `Draft.id`.
   */
  files: FieldFiles
  /** The model and the effort of the session. */
  choice: AgentChoice
  models: readonly AgentModel[]
  /** The favourites of the reader, which the model menu lists first. */
  favourites?: readonly AgentChoice[]
  /** The agent of a session with messages (decision 51). */
  sessionAgent?: Agent
  /** A turn runs, so a message steers it, and Stop ends it. */
  running: boolean
  stopping: boolean
  sending: boolean
  /** A notice says why a message cannot go yet, so Send is off. */
  blocked: boolean
  /**
   * The agent login that a message uses when it is not the reader's own:
   * the login of another member, or the org login, which a label in the
   * bar names. A message on the reader's own login has no label.
   */
  login?: SessionLogin
  /**
   * A message starts a new linked session, so it does not steer a running
   * turn of this session. Stop still ends that turn.
   */
  startsSession?: boolean
  onChangeText: (text: string) => void
  onSend: () => void
  onStop: () => void
  /**
   * Attaches the files of a pick or a drop to the draft. It gives their IDs
   * at once, while they upload, so their chips go into the text in the same
   * event. A dropped folder comes as its zip. `refusals` names each folder
   * of a drop whose zip is too large or that the browser could not read.
   */
  onAttach: (
    files: readonly File[],
    refusals?: IntakeRefusals,
  ) => readonly string[]
  onChooseModel: (choice: AgentChoice) => void
  /** The field takes the focus when it shows, as `ComposerFocus` says. */
  focus?: ComposerFocus | null
  /**
   * The tools of the host, such as Capabilities. A computer shows each icon
   * after the attach button. A phone holds Attach files and the tools in
   * the menu of one + button.
   */
  tools?: readonly ComposerTool[]
  /**
   * The chip that Add to chat asks the field for. The field takes it once,
   * when the composer shows it, as `useRequestedMention` says.
   */
  mention?: MentionRequest | null
  /** The field took the chip of `mention`. */
  onMentionTaken?: (request: MentionRequest) => void
  /**
   * The dictation owner of the draft, from `ChatController.dictationOwner`
   * for `draft.id`. Dictate records for this owner, and its text goes to
   * this draft only, also from another chat whose draft has an equal ID.
   */
  dictation: DictationOwner
}
