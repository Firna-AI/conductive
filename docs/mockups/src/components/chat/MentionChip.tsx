import type { ReactNode } from 'react'
import type { FilePart } from '../../../../../src/chat/links/chat-parts'
import {
  picturePress,
  type PicturePress,
} from '../../../../../src/chat/links/picture-press'
import type { FileEntry } from '../../../../../src/shared/generated/FileEntry'
import {
  lineLabel,
  type LineRange,
} from '../../../../../src/shared/line-target'
import { answerShot, shotViews } from '../../fixtures/answerFiles'
import type { MentionEntry } from '../../../../../src/ui/components/chat/mentionEntry'
import { CheckoutPicture, screenshotSize } from '../../fixtures/pictures'
import { branchPictures } from '../../fixtures/files'
import { FlowDiagram } from '../../fixtures/flowDiagram'
import { flowDiagramSize } from '../../fixtures/flowDiagramSource'
import { paths } from '../../paths'
import {
  storedPicturePaths,
  storedPictureState,
} from '../../storedPicturePaths'
import inline from '../../../../../src/ui/components/common/InlineText.module.css'
import { ScreenLink } from '../common/ScreenLink'
import { EntryIcon } from '../../../../../src/ui/components/files/fileIcons'
import { previewPaths } from '../files/previewPaths'
import {
  AnswerPicture,
  type PictureState,
} from '../../../../../src/ui/components/chat/AnswerPicture'
import { mockupEntry } from './chatReading'
import { useChatPictures, type PictureRead } from './chatPictures'
import { useChatTree } from './chatTree'
import { entryName } from '../../../../../src/ui/components/chat/entryPaths'
import { FileChip } from '../../../../../src/ui/components/chat/FileChip'

/** The icon of an entry, as the All files of the mockups draws it. */
export function iconOf(entry: MentionEntry) {
  return <EntryIcon folder={entry.folder} name={entryName(entry)} size={12} />
}

/**
 * The page that a press on a file chip opens, when the mockups draw it: the
 * tab of the file, as a press in All files opens it. A press on a folder
 * chip shows All files with the folder open, which no view draws.
 */
function filePage(entry: MentionEntry): string | undefined {
  return entry.preview ? previewPaths[entry.preview] : undefined
}

/**
 * The page that a press on a file chip with a line target opens, when the
 * mockups draw it: the file tab in source mode, with the lines in view and
 * marked.
 */
function linePage(entry: MentionEntry): string | undefined {
  return entry.preview === 'code' ? paths.codeAtLine : undefined
}

/** The line target as the name of a chip shows it: `:42`, `:42-50`, or ''. */
function linesLabel(lines: LineRange | null): string {
  return lines ? `:${lineLabel(lines)}` : ''
}

/**
 * The chip of a file or a folder of the tree, as the reader of the app
 * finds it. A line target adds `:42` or `:42-50` to its name and to its
 * title, and a press opens the file at the line.
 */
export function MentionChip(props: { part: FilePart }) {
  const { entry, lines, source } = props.part
  const mention = mockupEntry(entry)
  const label = linesLabel(lines)
  const to = lines ? linePage(mention) : filePage(mention)
  return (
    <FileChip
      entry={mention}
      icon={iconOf(mention)}
      mention={source}
      lines={label || undefined}
      name={entry.name}
      opener={to ? (chip) => <ScreenLink {...chip} to={to} /> : undefined}
      title={lines ? `${entry.path}${label}` : undefined}
    />
  )
}

/**
 * The page that a press on a link or a picture of a file opens, when the
 * mockups draw it, and its title: the path, with its lines.
 */
function linkOf(entry: FileEntry, lines: LineRange | null) {
  const mention = mockupEntry(entry)
  return {
    to: lines ? linePage(mention) : filePage(mention),
    title: `${entry.path}${linesLabel(lines)}`,
  }
}

/**
 * A Markdown link or image of an answer to a file of the tree: a normal
 * link with its label, which opens the file as its chip does, when the
 * mockups draw that page (answer chip decision 4).
 */
export function FileLinkText(props: {
  entry: FileEntry
  lines: LineRange | null
  children: ReactNode
}) {
  const { to, title } = linkOf(props.entry, props.lines)
  return to ? (
    <ScreenLink className={inline.link} title={title} to={to}>
      {props.children}
    </ScreenLink>
  ) : (
    <span className={inline.link} title={title}>
      {props.children}
    </span>
  )
}

/**
 * The drawing of the picture file `path`, which the mockups draw: a
 * screenshot of the agent or the SVG drawing of the branch.
 */
function drawingOf(path: string, label: string) {
  if (path === branchPictures.diagram) {
    return { size: flowDiagramSize, picture: <FlowDiagram label={label} /> }
  }
  const view = shotViews[path]
  if (view === undefined) return undefined
  const picture = <CheckoutPicture label={label} view={view} />
  return { size: screenshotSize, picture }
}

/**
 * What the picture of `path` shows for the reads of the chat. The picture
 * files of the tree are the screenshots of the agent and the SVG drawing,
 * which the mockups draw. A picture file without a drawing shows its link.
 */
function pictureState(
  read: PictureRead | undefined,
  label: string,
  path: string,
): PictureState {
  const drawing = drawingOf(path, label)
  if (read === undefined || drawing === undefined) return { kind: 'link' }
  if (read === 'loading') return { kind: 'loading' }
  return { kind: 'picture', ...drawing }
}

/**
 * Where the picture shows from, as `picturePress` of the app reads it: from
 * its stored picture while the chat reads stored pictures, else from the
 * live file, or from neither while its box or its link shows.
 */
function shownFrom(
  read: PictureRead | undefined,
  state: PictureState,
): 'stored' | 'live' | null {
  if (state.kind !== 'picture') return null
  return read === 'stored' ? 'stored' : 'live'
}

/**
 * The page of what a press on the picture of `entry` opens, as
 * `picturePress` of the app says, when the mockups draw it: the file tab,
 * as its link opens it, or the stored picture of the screenshot after.png
 * with no resume (stored picture design call 10). The stored picture shows
 * over the stopped workspace or, in a chat without the files of its
 * workspace, over the archived workspace.
 */
function picturePage(
  press: PicturePress,
  entry: FileEntry,
  lines: LineRange | null,
  files: boolean,
): string | undefined {
  if (press === 'file-tab') return linkOf(entry, lines).to
  if (press !== 'stored' || entry.path !== answerShot) return undefined
  return storedPicturePaths.answer[storedPictureState(files)].copy
}

/**
 * A Markdown image of an answer to a picture file: its picture, which opens
 * the file as its link does (screenshot decision 2). `label` is its
 * alternative text, and `listed` says that the tree lists the file. While
 * the reads of the chat run, the box of the label shows. While the cloud
 * computer does not run, the picture shows from its stored picture. A press
 * opens what `picturePress` of the app says: the file tab, or that copy
 * with no resume while the cloud computer does not run (stored picture
 * design call 10). A chat that reads no picture, as for a message from
 * before the stored pictures, shows the link, which opens the file tab. A
 * file that the tree does not list, as in a chat without a tree, shows only
 * the label then.
 */
export function FilePicture(props: {
  entry: FileEntry
  lines: LineRange | null
  label: string
  listed: boolean
}) {
  const read = useChatPictures()
  const files = useChatTree()
  const { entry, lines, label, listed } = props
  const state = pictureState(read, label, entry.path)
  // Without a picture, the image of a file that the tree does not list shows
  // its label only, as in a removed workspace.
  if (state.kind === 'link' && !listed) return label
  const press = picturePress({
    shows: shownFrom(read, state),
    running: read === 'shown' || read === 'loading',
    files,
    listed,
  })
  const to = picturePage(press, entry, lines, files)
  return (
    <AnswerPicture
      label={label}
      opener={to ? (target) => <ScreenLink {...target} to={to} /> : undefined}
      state={state}
      title={linkOf(entry, lines).title}
    />
  )
}
