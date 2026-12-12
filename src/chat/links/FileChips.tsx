import type { ReactNode } from 'react'
import type { FileEntry } from '../../shared/generated/FileEntry'
import { entryName } from '../../ui/components/chat/entryPaths'
import { FileChip } from '../../ui/components/chat/FileChip'
import { SentFileChip } from '../../ui/components/chat/SentFileChip'
import type { ChipOpener } from '../../ui/components/chat/WorkspaceChip'
import { lineLabel } from '../../shared/line-target'
import { MentionIcon } from '../mentions/MentionIcon'
import { useChatMentions } from '../mentions/MentionsContext'
import type { AttachmentPart, FilePart } from './chat-parts'
import { fileOpener, fileTitle } from './file-opener'
import { chipPress, hasStoredPicture } from './picture-press'
import { useStoredChip } from './stored-chip'
import { useStoredPictures } from './stored-pictures'

/**
 * A file or a folder in a sent message or an answer: a link of the app to
 * the file, or to All files with the folder open, as a press in All files
 * opens them. A file with `lines` opens as text at the lines, and its name
 * and title end with them, as in `app.ts:42`. A click with a modifier key
 * stays with the browser.
 */
export function FileLink(props: { part: FilePart }) {
  const mentions = useChatMentions()
  const { entry, lines } = props.part
  const folder = entry.kind === 'directory'
  const at = lines ? `:${lineLabel(lines)}` : ''
  return (
    <FileChip
      entry={{ path: entry.path, folder }}
      icon={<MentionIcon entry={entry} size={12} />}
      mention={props.part.source}
      lines={at || undefined}
      name={entry.name}
      opener={
        mentions
          ? (chip) => <a {...chip} {...fileOpener(mentions, entry, lines)} />
          : undefined
      }
      title={fileTitle(entry, lines)}
    />
  )
}

/**
 * An attached file of a sent message, at the place of its mention. A press
 * opens what `chipPress` says, as "Chips of attached files" of
 * `file-mentions.md` says. While the message has not gone out, `opens` is
 * false, because the copy does not exist yet, and the chip opens nothing.
 * While the cloud computer runs, the chip is a link of the app to the file
 * tab of the copy, as a file chip opens its file, and a click with a
 * modifier key stays with the browser. While it does not run, the chip of
 * a picture file up to the read limit opens its stored picture with no
 * resume, also in an archived workspace. Without a stored picture, the
 * press opens the file tab, and in a chat without the files of the
 * workspace, such as an archived one, the chip then opens nothing.
 */
export function AttachmentLink(props: {
  part: AttachmentPart
  opens: boolean
}) {
  const mentions = useChatMentions()
  const stored = useStoredPictures()
  const files = props.opens ? mentions : null
  const { path, attachment } = props.part
  const openFile = files ? () => files.openFile(path) : null
  const chip = useStoredChip(attachment, openFile)
  const press = chipPress({
    opens: props.opens,
    running: stored?.running ?? true,
    files: files !== null,
    stored: stored !== null && hasStoredPicture(attachment),
    missing: chip.missing,
  })
  const copy: FileEntry = {
    path,
    name: entryName({ path }),
    kind: 'file',
    change: null,
  }
  const opener = (opened: ChipOpener): ReactNode => {
    if (press === 'stored') {
      return <button {...opened} onClick={chip.open} type="button" />
    }
    if (press === 'file-tab' && files) {
      return <a {...opened} {...fileOpener(files, copy, null)} />
    }
    return <span {...opened} />
  }
  return (
    <SentFileChip
      file={attachment}
      mention={props.part.source}
      opener={press === 'none' ? undefined : opener}
    />
  )
}
