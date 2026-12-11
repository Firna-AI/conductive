import { pictureType } from '../../files/page/file-view'
import type { FileEntry } from '../../shared/generated/FileEntry'
import { splitLineTarget } from '../../shared/line-target'
import {
  absoluteTarget,
  everyFile,
  fileLinkTarget,
  type FileTarget,
} from '../links/file-targets'
import type { InlineImage } from './agent-inline'
import { labelParts, plainLabel } from './answer-labels'
import type { AnswerReading, FileLinkPart } from './answer-parts'

// The pictures of the Markdown images of agent messages, as `answerParts`
// reads them. "Pictures in answers" of `file-mentions-answers.md` gives the
// rules.

/**
 * The picture of the Markdown image of a picture file, such as
 * `![Phone view](shots/after.png)`, and the text that it shows. The text
 * comes from the image as the agent wrote it, never from a lookup of its
 * address.
 */
export interface ImagePicture {
  /** The image as the agent wrote it, which a copy of the picture gives. */
  source: string
  /**
   * The address as the parser reads it, `InlineImage.href`, which names the
   * stored picture of the image with its agent message.
   */
  address: string
  /** The alt text as plain text, as `plainLabel` gives it. */
  alt: string
  /**
   * The path of the file, for the title of the picture, and the name of the
   * file, for its label without alt text and for its window, when the image
   * holds the path of its address as is. Else null, and the picture shows
   * no path.
   */
  shown: { path: string; name: string } | null
}

/**
 * Whether the image of an entry can show as its picture: a PNG, JPEG, GIF,
 * WebP, or SVG file, by `pictureType`. A folder never shows one. The copy
 * of agent pictures in the Worker reads images by the same rule.
 */
export function isPictureFile(entry: FileEntry): boolean {
  return entry.kind === 'file' && pictureType(entry.path) !== undefined
}

/**
 * The path and the name of the file of `target` that the picture of `image`
 * shows, only when the image holds the path of its address as is, after the
 * decode of its escapes. The exact-copy filter of the message saw that
 * text, so it hides each secret value of that path. A path that the image
 * writes in another form, such as with a `%` escape or a character
 * reference, can hold a value that the filter did not see, so the picture
 * then shows no path.
 */
function shownFile(
  image: InlineImage,
  target: FileTarget,
): ImagePicture['shown'] {
  let decoded: string
  try {
    decoded = decodeURI(image.href)
  } catch {
    return null
  }
  if (!image.source.includes(splitLineTarget(decoded).path)) return null
  const { path } = target.entry
  return { path, name: path.slice(path.lastIndexOf('/') + 1) }
}

/** The picture of an image whose target is a picture file, or null. */
export function pictureOf(
  target: FileTarget,
  image: InlineImage,
): ImagePicture | null {
  if (!isPictureFile(target.entry)) return null
  return {
    source: image.source,
    address: image.href,
    alt: plainLabel(labelParts(image.alt)),
    shown: shownFile(image, target),
  }
}

/**
 * The image of a picture file that the tree does not list, where the chat
 * shows stored pictures. The chat finds its stored picture by its message
 * and its address as the agent wrote it, whatever repository folder the
 * chat has now. So an absolute address that the folder of the chat does
 * not hold, as after a change of the repository or while the chat has no
 * folder, keeps its part too, as `absoluteTarget` reads it. Its label is
 * the alt text, as without a tree. Null for each other image, and for a
 * file that the tree lists but no chat text names, because its label hides
 * a secret value.
 */
export function unlistedPicture(
  image: InlineImage,
  reading: AnswerReading,
): FileLinkPart | null {
  const { stored, files } = reading
  if (!stored) return null
  const target =
    fileLinkTarget(image.href, everyFile, stored.root) ??
    absoluteTarget(image.href)
  if (!target || files?.refuses?.(target.entry.path)) return null
  const picture = pictureOf(target, image)
  if (!picture) return null
  return {
    kind: 'file-link',
    ...target,
    label: labelParts(image.alt),
    picture,
    listed: false,
  }
}
