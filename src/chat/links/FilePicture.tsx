import { useCallback, useRef, type ReactNode } from 'react'
import {
  AnswerPicture,
  type PictureOpener,
  type PictureState,
} from '../../ui/components/chat/AnswerPicture'
import { ChipCopyText } from '../../ui/components/chat/ChipCopyText'
import { isDrawing } from '../../files/page/file-view'
import { useChatMentions } from '../mentions/MentionsContext'
import { useNearView } from '../ui/near-view'
import { fileOpener, fileTitle } from './file-opener'
import type { FileTarget } from './file-targets'
import { picturePress, type PicturePress } from './picture-press'
import { usePictureRead, type PictureOutcome } from './picture-read'
import { useStoredPictures } from './stored-pictures'

/**
 * Where chat text shows the Markdown image of a picture file as its
 * picture: in the text of the agent message whose item in the transcript
 * has the ID `message`. The live reads of its pictures belong to that
 * item, so a newer answer reads a reused file name again. `messageId` is
 * the ID of the agent message, which names its stored pictures. Text
 * without it shows each image as its link.
 */
export interface AnswerPictures {
  message: string
  messageId?: string
}

/**
 * What the picture shows: the link while the chat reads no picture or the
 * read failed, the box of the label until the read and the decode end,
 * else the picture with the label as its alternative text.
 */
function stateOf(
  reads: boolean,
  outcome: PictureOutcome | null,
  label: string,
): PictureState {
  if (!reads || outcome?.kind === 'failed') return { kind: 'link' }
  if (!outcome) return { kind: 'loading' }
  const picture = <img alt={label} src={outcome.address} />
  return { kind: 'picture', size: outcome.size, picture }
}

/** Where the shown picture came from, or null while none shows. */
function shownFrom(outcome: PictureOutcome | null): 'stored' | 'live' | null {
  if (outcome?.kind !== 'drawn') return null
  return outcome.stored ? 'stored' : 'live'
}

/** The Markdown image of a picture file, in an agent message. */
interface FilePictureProps extends FileTarget {
  /** The image as the agent wrote it, which a copy of the picture gives. */
  source: string
  /** The address of the image as the parser reads it: its stored picture. */
  address: string
  /** The label as plain text: the alternative text and the text of the box. */
  label: string
  /** The agent message that the reads of the picture belong to. */
  pictures: AnswerPictures
  /** The tree lists the file, so a live read and the file tab can find it. */
  listed: boolean
  /** The label of the link, with its code and its marks. */
  children: ReactNode
}

/**
 * The Markdown image of a picture file in an answer, as the shared
 * `AnswerPicture` draws it (screenshot decision 2). The read starts when the
 * picture comes near the view. It reads the stored picture of the image
 * first, in each state of the cloud computer, and the live file only when
 * the app keeps none, while the shell gives `ChatMentions.pictures`, which
 * it does only while the cloud computer runs, and only for a file of the
 * tree. Until the read and the decode end, the box of the label shows.
 * Without a picture, the image of a file of the tree shows as its link, and
 * the image of a file that the tree does not list shows its label as text.
 *
 * A press opens what `picturePress` says: the file tab, as the link of a
 * file does, or the stored picture, with no resume, while the cloud
 * computer does not run. A click with a modifier key on a link stays with
 * the browser. The title is the path. The alternative text and the box show
 * the label as plain text. The link shows it with its code and its marks,
 * as the link of each other file. A copy of the picture or of its box gives
 * the Markdown image as the agent wrote it, as a copy of a chip gives its
 * text. A copy of the link gives its label, as for each other link.
 */
export function FilePicture(props: FilePictureProps) {
  const mentions = useChatMentions()
  const stored = useStoredPictures()
  const { entry, lines, source, label, listed } = props
  const { message, messageId } = props.pictures
  const live = listed ? mentions?.pictures : undefined
  const storedSource =
    stored && messageId !== undefined
      ? { reads: stored.reads, messageId, address: props.address }
      : null
  const reads = storedSource !== null || live !== undefined
  const target = useRef<Element | null>(null)
  const take = useCallback((node: Element | null) => {
    target.current = node
  }, [])
  const near = useNearView(target, reads)
  const sources = { stored: storedSource, live }
  const outcome = usePictureRead(sources, entry.path, message, near)
  const state = stateOf(reads, outcome, label)
  const press: PicturePress = picturePress({
    shows: shownFrom(outcome),
    running: stored?.running ?? true,
    files: mentions !== null,
    listed,
  })
  if (state.kind === 'link' && !listed) return props.children
  const element = (parts: PictureOpener, children: ReactNode) => {
    if (press === 'file-tab' && mentions) {
      const opens = fileOpener(mentions, entry, lines)
      return (
        <a {...parts} {...opens} ref={take}>
          {children}
        </a>
      )
    }
    if (press === 'stored' && stored && outcome?.kind === 'drawn') {
      const picture = {
        address: outcome.address,
        name: entry.name,
        size: outcome.size,
        smooth: isDrawing(entry.path),
      }
      return (
        <button
          {...parts}
          onClick={() => stored.show(picture)}
          ref={take}
          type="button"
        >
          {children}
        </button>
      )
    }
    return (
      <span {...parts} ref={take}>
        {children}
      </span>
    )
  }
  const opener = (parts: PictureOpener) => {
    if (state.kind === 'link') return element(parts, props.children)
    return (
      <span data-mention={source}>
        {element(parts, parts.children)}
        <ChipCopyText text={source} />
      </span>
    )
  }
  return (
    <AnswerPicture
      label={label}
      opener={opener}
      state={state}
      title={fileTitle(entry, lines)}
    />
  )
}
