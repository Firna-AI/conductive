import { useRef, useState, type RefObject } from 'react'
import { Paperclip } from 'lucide-react'
import { filesWait } from '../../app/draft-files'

import { classes } from '../../ui/components/common/classes'
import styles from '../../ui/components/chat/Composer.module.css'
import { MentionAnchor } from '../../ui/components/chat/MentionList'
import { SessionLoginLabel } from '../../ui/components/chat/SessionLogin'
import { useShortcutOffer } from '../../shell/shortcuts/shortcut-context'
import { useComposerDictation } from '../dictation/use-dictation'
import { IconButton } from '../ui/actions'
import { FolderNotice, noticedFolder, OversizeNotice } from './AttachmentChips'
import { ChipTextField } from './chip-field/ChipTextField'
import type { FieldHandle } from './chip-field/focus-plugins'
import local from './chat.module.css'
import { useDropAreaHandlers } from './chat-drop-area'
import { useComposerDrop } from './composer-drop'
import { SendButton, StopButton } from './ComposerButtons'
import { ComposerEnd, DictationNotice } from './ComposerDictation'
import { ComposerStart } from './ComposerMenu'
import type { ComposerProps } from './composer-props'
import { useRequestedFocus, useRequestedMention } from './composer-requests'
import { ModelPicker } from './ModelPicker'
import { useSendKey } from './send-key'

/**
 * The keys of the composer while it shows: Focus the message field, Attach
 * files as the paperclip does, and Stop the agent as Stop does while a turn
 * runs. The model picker offers its own keys.
 */
function useComposerKeys(props: {
  field: RefObject<FieldHandle | null>
  files: RefObject<HTMLInputElement | null>
  stop: (() => void) | null
}) {
  const { field, files } = props
  useShortcutOffer('focus-message', () => field.current?.focus())
  useShortcutOffer('attach-files', () => files.current?.click())
  useShortcutOffer('stop-agent', props.stop)
}

/**
 * The message box: the text, with a chip for each attached file at its
 * place, then a bar with the attach button, the icons of the tools of the
 * host, such as Capabilities, the model picker, and Send. A phone holds
 * Attach files and the tools in the menu of one + button, and shows Stop as
 * its icon, so the model and a login label stay readable. The
 * files of a pick go into the text at the caret, or at the end when the text
 * has no caret, and a chip that leaves the text takes its file off the
 * draft. The whole box takes a drop of files, as `useComposerDrop` says,
 * also while a message sends or a file uploads. In the chat, the whole
 * column takes it for the box, as `useChatDropArea` says. Send waits while
 * a file uploads or failed. Files over the size limit and a folder that
 * could not be read get a notice over the box, which can open the file
 * picker again.
 * While a turn runs, a message steers the turn, and Stop sits beside Send.
 * While the sandbox is not ready, Send still sends, and the workspace queues
 * the message. When a message spends the agent login of another member or
 * the org login, a label after the model picker names that login, so the
 * box keeps its place.
 * Enter follows the shared rule of `useSendKey`: on desktop, Enter sends and
 * Shift+Enter starts a new line. The text field asks the send key before it
 * adds a line, so Enter never adds a line to a message that it sends. A
 * pasted workspace link shows as a chip, and the draft keeps the plain link.
 * In a chat with the files of its workspace, `@` opens the list of the files
 * and folders just above the box, and a pick shows as a file chip. There,
 * `/` opens the list of the skills of the agent of the chosen model, and a
 * pick shows as a skill chip. A focus
 * request, such as from a click on the workspace in the sidebar, puts the
 * caret in the field when it shows. The chip of Add to chat goes into the
 * field when it shows, before the focus of a request of the same render.
 * Dictate sits just before Send, and on a phone in the place of Send while
 * the draft is empty, as `ComposerEnd` says. It records for the dictation
 * owner of the draft. Send waits while a dictation of the draft runs, as
 * the draft says. Escape in the field drops a recording, and the text of a
 * recording goes into the field as `useComposerDictation` says. The notice
 * of a problem of dictation stands over the box, and a send from this box
 * ends it.
 */
export function Composer(props: ComposerProps) {
  const picker = useRef<HTMLInputElement>(null)
  const field = useRef<FieldHandle>(null)
  const [mentionHost, setMentionHost] = useState<HTMLDivElement | null>(null)
  const { draft } = props
  useComposerKeys({
    field,
    files: picker,
    stop: props.running && !props.stopping ? props.onStop : null,
  })
  const dictation = useComposerDictation({
    owner: props.dictation,
    field,
    editable: true,
  })
  const empty = draft.text.trim() === '' && draft.files.length === 0
  const off =
    empty ||
    props.blocked ||
    props.sending ||
    filesWait(draft.files) ||
    draft.dictating
  const send = () => {
    dictation.sent()
    props.onSend()
  }
  const steers = props.running && props.startsSession !== true
  const sendKey = useSendKey(!off, send)
  const focus = props.focus ?? null
  useRequestedMention(field, props.mention ?? null, props.onMentionTaken, focus)
  useRequestedFocus(field, focus)
  // The field takes changes while the composer shows, so the box takes a
  // drop also while Send is off.
  const drop = useComposerDrop({
    field,
    editable: true,
    attach: props.onAttach,
  })
  const boxDrops = useDropAreaHandlers(drop.handlers)
  const pick = () => picker.current?.click()
  return (
    <>
      <OversizeNotice onAttach={pick} refused={draft.refused} />
      <FolderNotice folder={noticedFolder(draft)} onAttach={pick} />
      <DictationNotice dictation={dictation} />
      <div className={styles.wrap}>
        <MentionAnchor onElement={setMentionHost}>
          <div
            className={classes(
              styles.composer,
              drop.dropping && styles.dropping,
            )}
            {...boxDrops}
          >
            <ChipTextField
              agent={props.choice.agent}
              caretAtEnd
              files={props.files}
              handle={field}
              label="Message"
              lines={2}
              maxLines={8}
              mentionHost={mentionHost}
              onAttach={props.onAttach}
              onChangeText={props.onChangeText}
              onEnter={sendKey}
              onEscape={dictation.escape}
              owner={draft.id}
              placeholder={
                steers ? 'Steer the agent while it works' : 'Message the agent'
              }
              value={draft.text}
            />
            <div className={styles.bar}>
              <ComposerStart
                attach={pick}
                attachButton={
                  <IconButton
                    icon={Paperclip}
                    label="Attach files"
                    onPress={pick}
                    shortcut="attach-files"
                  />
                }
                tools={props.tools ?? []}
              />
              <input
                aria-hidden
                className={local.fileInput}
                multiple
                onChange={(event) => {
                  const chosen = [...(event.currentTarget.files ?? [])]
                  event.currentTarget.value = ''
                  field.current?.insertFiles(props.onAttach(chosen))
                }}
                ref={picker}
                tabIndex={-1}
                type="file"
              />
              <ModelPicker
                choice={props.choice}
                favourites={props.favourites}
                models={props.models}
                onChoose={props.onChooseModel}
                sessionAgent={props.sessionAgent}
              />
              {props.login ? <SessionLoginLabel {...props.login} /> : null}
              <span className={styles.spacer} />
              {props.running ? (
                <StopButton onStop={props.onStop} stopping={props.stopping} />
              ) : null}
              <ComposerEnd
                dictation={dictation}
                empty={empty}
                send={
                  <SendButton off={off} onSend={send} sending={props.sending} />
                }
              />
            </div>
          </div>
        </MentionAnchor>
      </div>
    </>
  )
}
