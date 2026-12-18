import type { ReactNode } from 'react'
import type { AgentChoice, AgentKey } from '../../fixtures/agents'
import type { Attachment } from '../../fixtures/attachments'
import {
  CapabilitiesButton,
  type CapabilitiesControl,
} from '../capabilities/CapabilitiesButton'
import { ScreenLink } from '../common/ScreenLink'
import { iconButton } from '../../entries/components/common/actions.mockup'
import { classes } from '../../../../../src/ui/components/common/classes'
import { useTouch } from '../../../../../src/ui/components/common/touch'
import { StopButton } from './ComposerButtons'
import { ComposerEnd, type ComposerDictation } from './ComposerDictation'
import { ComposerMenu, type ComposerMenuState } from './ComposerMenu'
import type { MentionTree } from './FileMentionList'
import { fileMentionList } from '../../entries/components/chat/FileMentionList.mockup'
import { mentionAnchor } from '../../entries/components/chat/MentionList.mockup'
import { messageField } from '../../entries/components/chat/MessageField.mockup'
import { modelPicker } from '../../entries/components/chat/ModelPicker.mockup'
import type { SessionLogin } from '../../../../../src/ui/components/chat/SessionLogin'
import { sessionLoginLabel } from '../../entries/components/chat/SessionLogin.mockup'
import { SkillMentionList, type SkillSource } from './SkillMentionList'
import { defined } from '../../defined'
import styles from '../../../../../src/ui/components/chat/Composer.module.css'

export type ComposerState = {
  /** The model and the effort of the next message. */
  choice: AgentChoice
  /** An agent turn runs, so a message steers it, and Stop ends it. */
  running: boolean
  /**
   * A message starts a new linked session, so it does not steer a running
   * turn of this session. Stop still ends that turn.
   */
  startsSession?: boolean
  /**
   * The text of the message. Each attached file is a chip at its mark in
   * the text.
   */
  draft: string
  /**
   * The attached files, whose chips stand in the text. Send waits while a
   * file uploads, and while a failed upload waits for Try again or its
   * removal, so a message goes with all of its files.
   */
  attachments: readonly Attachment[]
  /**
   * Files hover over the box, so the box shows the drop state: a full
   * border in the accent colour. A drop on the text puts the files at the
   * caret under the pointer, and a drop on the rest of the box puts them
   * at the caret, or at the end.
   */
  drop?: boolean
  /**
   * A view runs no script, so this draws the caret at that index of the
   * draft: the drop caret during a drag, or the caret after a drop or a
   * pick.
   */
  caret?: number
  /** The screen that the attach button leads to, when the mockups draw it. */
  attachTo?: string
  /** The model picker is open. */
  picker?: boolean
  /**
   * The favourites of the model menu, by default those of the viewer. With
   * none, the menu starts with All models.
   */
  favourites?: readonly AgentChoice[]
  /** The submenu of All models of the open model menu is open. */
  allModels?: boolean
  /**
   * The agent of the session, once it has messages. A model of the other
   * agent opens a new session with the draft (decision 51).
   */
  sessionAgent?: AgentKey
  /**
   * The composer of a session tab, where the key of Fast mode runs, so the
   * Fast row of the picker shows that key (fast mode decision 258).
   */
  fastKey?: boolean
  /**
   * The models that the picker leaves out: in a session of the viewer on an
   * own endpoint login, the models that the model list of the endpoint does
   * not name.
   */
  hiddenModels?: readonly string[]
  /** The text of an empty box. */
  placeholder?: string
  /** The screen that Send leads to, when the mockups draw it. */
  sendTo?: string
  /** The agent of the chosen model is not connected, so Send is off. */
  blocked?: boolean
  /**
   * The agent login that a message uses when it is not the own login of the
   * viewer: the login of another member, or the org login. A label in the
   * bar names it. A message on the own login of the viewer has no label.
   */
  sessionLogin?: SessionLogin
  /**
   * The list of `@` is open above the box, for the query after the last `@`
   * of the draft, with the file tree as the workspace has it.
   */
  mention?: MentionTree
  /**
   * The list of `/` is open above the box, for the query after the last `/`
   * of the draft, with the skills as the workspace has them.
   */
  skills?: SkillSource
  /**
   * A view has no pointer, so this draws it over the icon of the first chip
   * of the text.
   */
  pointer?: boolean
  /**
   * A view has no pointer, so this draws it over the name of the first chip
   * of the text, a skill chip, which a press opens in the skill tab.
   */
  namePointer?: boolean
  /**
   * A picker in place of the model picker, for a page that draws the model
   * menu in another place, such as above the page in
   * `app/chat/menu-placement`.
   */
  pickerPart?: ReactNode
  /**
   * The Capabilities icon beside the attach button, and its control when
   * it is open (secrets decisions 6 and 8).
   */
  capabilities?: CapabilitiesControl
  /**
   * The menu of the one button of a phone, which holds Attach files and
   * Capabilities (secrets decision 16 G). A computer has no such menu.
   */
  menu?: ComposerMenuState
  /**
   * Dictate before Send, with its recording or its transcription, as
   * `ComposerEnd` places it. Each screen draws it, at rest unless a page of
   * dictation draws another state. Without it, the bar shows Send alone.
   */
  dictation?: ComposerDictation
}

/**
 * The query of a list: the text after the last `@` of the draft for the
 * list of files, or after the last `/` for the list of skills.
 */
function queryAfter(draft: string, mark: '@' | '/'): string {
  return draft.slice(draft.lastIndexOf(mark) + 1)
}

/**
 * The message box: the text, with a chip for each attached file at its
 * place, then a bar with the attach button, the Capabilities icon, the
 * model picker, and Send. The Capabilities icon opens what the agents of
 * the workspace can use. A phone holds Attach files and Capabilities in
 * the menu of one button, and shows Stop as its icon, so the model and a
 * login label stay readable (secrets decision 16 G).
 * The attach button puts each picked file at the caret, or at the end. The
 * whole box takes a drop of files, and shows the drop state while files
 * hover over it. While a turn runs, a message steers the turn unless it
 * starts a new linked session. Stop ends the running turn. While the
 * sandbox is not ready, also during and after a failed first start, Send
 * queues the message in the workspace. Send waits for the uploads of the
 * files, whose chips show their state. When a message spends the agent
 * login of another member, a label after the model picker names that
 * login, so the box keeps its place. A pasted workspace link shows as a
 * chip, and the draft keeps the plain link. `@` opens the list of the
 * files and folders of the workspace above the box, and a pick puts a file
 * chip into the text. `/` opens the list of skills in the same place, and
 * a pick puts a skill chip into the text. Dictate sits just before Send,
 * and on a phone in the place of Send while the draft is empty, as
 * `ComposerEnd` says.
 */
export function Composer(props: ComposerState & { lines?: number }) {
  const steers = props.running && props.startsSession !== true
  const placeholder = steers
    ? 'Steer the agent while it works'
    : (props.placeholder ?? 'Message the agent')
  const uploads = props.attachments.some((file) => file.state !== undefined)
  const off = props.blocked === true || uploads
  const phone = useTouch()
  const attach = (
    <iconButton.Component
      icon="paperclip"
      label="Attach files"
      moklyInstance="attach-files"
    />
  )
  return (
    <div className={styles.wrap}>
      <mentionAnchor.Component moklyInstance="mention-anchor">
        {props.mention ? (
          <fileMentionList.Component
            moklyInstance="file-mentions"
            query={queryAfter(props.draft, '@')}
            tree={props.mention}
          />
        ) : null}
        {props.skills ? (
          <SkillMentionList
            query={queryAfter(props.draft, '/')}
            source={props.skills}
          />
        ) : null}
        <div
          className={classes(styles.composer, props.drop && styles.dropping)}
        >
          <messageField.Component
            files={props.attachments}
            lines={props.lines ?? 2}
            maxLines={8}
            moklyInstance="message-field"
            placeholder={placeholder}
            text={props.draft}
            {...defined({
              caret: props.caret,
              pointer: props.pointer,
              namePointer: props.namePointer,
            })}
          />
          <div className={styles.bar}>
            {phone ? (
              <ComposerMenu
                attachTo={props.attachTo}
                capabilities={props.capabilities}
                state={props.menu}
              />
            ) : (
              <>
                {props.attachTo ? (
                  <ScreenLink asChild to={props.attachTo}>
                    {attach}
                  </ScreenLink>
                ) : (
                  attach
                )}
                {props.capabilities ? (
                  <CapabilitiesButton
                    {...props.capabilities}
                    placement="above-start"
                  />
                ) : null}
              </>
            )}
            {props.pickerPart ?? (
              <modelPicker.Component
                choice={props.choice}
                moklyInstance="model-picker"
                {...defined({
                  allModels: props.allModels,
                  fastKey: props.fastKey,
                  favourites: props.favourites,
                  hiddenModels: props.hiddenModels,
                  open: props.picker,
                  sessionAgent: props.sessionAgent,
                })}
              />
            )}
            {props.sessionLogin ? (
              <sessionLoginLabel.Component
                moklyInstance="session-login"
                owner={props.sessionLogin.owner}
              />
            ) : null}
            <span className={styles.spacer} />
            {props.running ? <StopButton /> : null}
            <ComposerEnd
              dictation={props.dictation}
              draft={props.draft}
              empty={props.draft === '' && props.attachments.length === 0}
              off={off}
              sendTo={props.sendTo}
            />
          </div>
        </div>
      </mentionAnchor.Component>
    </div>
  )
}
