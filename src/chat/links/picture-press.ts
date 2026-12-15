import { pictureType } from '../../files/page/file-view'
import { FILE_READ_MAX_BYTES } from '../../shared/files'

/**
 * What a press on a picture of the chat, or on the chip of an attached
 * file, opens: the file tab, the stored picture in its window or on its
 * page with no resume, or nothing.
 */
export type PicturePress = 'file-tab' | 'stored' | 'none'

/**
 * What a press on the Markdown image of a picture file in an answer opens,
 * as "Pictures in answers" of `file-mentions-answers.md` says.
 *
 * - `shows`: the picture shows from its stored picture, from the live file,
 *   or not, as while its box or its link shows.
 * - `running`: the cloud computer runs.
 * - `files`: the chat has the files of the workspace, so it can open a file
 *   tab. An archived workspace has none.
 * - `listed`: the tree lists the file.
 *
 * A stored picture opens itself while the cloud computer does not run, or
 * where no file tab can open. Else the press opens the file tab, as today:
 * for a file of the tree in each state, and for a file that the tree does
 * not list only while its picture shows, because its label is text.
 */
export function picturePress(input: {
  shows: 'stored' | 'live' | null
  running: boolean
  files: boolean
  listed: boolean
}): PicturePress {
  const { shows, running, files, listed } = input
  if (shows === 'stored' && (!running || !files)) return 'stored'
  if (files && (listed || shows !== null)) return 'file-tab'
  return 'none'
}

/**
 * Whether an attached file has a stored picture: a PNG, JPEG, GIF, WebP, or
 * SVG file by the extension of its name, from 1 byte up to the read limit.
 * An empty file has no picture to draw, as `fileView` says. The copy of
 * attached images in the Worker stores a picture by this rule, and the
 * chip of an attached file reads one by it.
 */
export function hasStoredPicture(file: {
  name: string
  sizeBytes: number
}): boolean {
  return (
    pictureType(file.name) !== undefined &&
    file.sizeBytes > 0 &&
    file.sizeBytes <= FILE_READ_MAX_BYTES
  )
}

/**
 * What a press on the chip of an attached file opens, as "Chips of attached
 * files" of `file-mentions.md` says.
 *
 * - `opens`: the message went out to the agent, so its copy exists.
 * - `running`: the cloud computer runs.
 * - `files`: the chat has the files of the workspace, so it can open a file
 *   tab. An archived workspace has none.
 * - `stored`: the file can have a stored picture, as `hasStoredPicture`
 *   says, and the chat reads stored pictures.
 * - `missing`: an earlier press found no stored picture.
 *
 * The chip opens nothing before its message goes out. While the cloud
 * computer runs, it opens the file tab. Else it opens its stored picture,
 * and without one it keeps the file tab, or nothing without files.
 */
export function chipPress(input: {
  opens: boolean
  running: boolean
  files: boolean
  stored: boolean
  missing: boolean
}): PicturePress {
  const { opens, running, files, stored, missing } = input
  if (!opens) return 'none'
  if (running && files) return 'file-tab'
  if (stored && !missing) return 'stored'
  return files ? 'file-tab' : 'none'
}
