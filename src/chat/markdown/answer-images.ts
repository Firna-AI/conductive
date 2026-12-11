import { pictureType } from '../../files/page/file-view'
import type { FileEntry } from '../../shared/generated/FileEntry'
import {
  everyFile,
  fileLinkTarget,
  type FileTarget,
} from '../links/file-targets'
import type { InlineImage } from './agent-inline'
import { labelParts } from './answer-labels'
import type { AnswerReading, FileLinkPart } from './answer-parts'

// The pictures of the Markdown images of agent messages, as `answerParts`
// reads them. "Pictures in answers" of `file-mentions-answers.md` gives the
// rules.

/**
 * Whether the image of an entry can show as its picture: a PNG, JPEG, GIF,
 * WebP, or SVG file, by `pictureType`. A folder never shows one. The copy
 * of agent pictures in the Worker reads images by the same rule.
 */
export function isPictureFile(entry: FileEntry): boolean {
  return entry.kind === 'file' && pictureType(entry.path) !== undefined
}

/** The picture of an image whose target is a picture file, or null. */
export function pictureOf(
  target: FileTarget,
  image: InlineImage,
): FileLinkPart['picture'] {
  return isPictureFile(target.entry)
    ? { source: image.source, address: image.href }
    : null
}

/**
 * The image of a picture file that the tree does not list, read as the copy
 * of agent pictures reads it, where the chat shows stored pictures. Its
 * label is the alt text, as without a tree. Else null.
 */
export function unlistedPicture(
  image: InlineImage,
  reading: AnswerReading,
): FileLinkPart | null {
  const { stored } = reading
  const target = stored && fileLinkTarget(image.href, everyFile, stored.root)
  if (!target || !isPictureFile(target.entry)) return null
  return {
    kind: 'file-link',
    ...target,
    label: labelParts(image.alt),
    picture: { source: image.source, address: image.href },
    listed: false,
  }
}
