import { pictureType } from '../../files/page/file-view'
import type { FileEntry } from '../../shared/generated/FileEntry'
import { splitLineTarget } from '../../shared/line-target'
import { pictureCopy } from '../../ui/components/files/pictureCopy'
import {
  absoluteTarget,
  everyFile,
  fileLinkTarget,
  type FileTarget,
} from '../links/file-targets'
import type { InlineImage } from './agent-inline'
import { labelParts, plainLabel, shownText } from './answer-labels'
import type { AnswerPart, AnswerReading, FileLinkPart } from './answer-parts'

// The pictures of the Markdown images of agent messages, as `answerParts`
// reads them. "Pictures in answers" of `file-mentions-answers.md` gives the
// rules.

/**
 * The picture of the Markdown image of a picture file, such as
 * `![Phone view](shots/after.png)`, and the text that it shows. The text
 * comes from the label of its part and from the entry of the tree, never
 * from a lookup of an address that the tree does not list.
 */
export interface ImagePicture {
  /** The image as the agent wrote it, which a copy of the picture gives. */
  source: string
  /**
   * The address as the parser reads it, `InlineImage.href`, which names the
   * stored picture of the image with its agent message.
   */
  address: string
  /**
   * The name of the picture as plain text: its alternative text and the
   * label of its box. It holds the words of the label of its part, as
   * `plainLabel` gives them, so the picture, its box, and its link show
   * one name.
   */
  label: string
  /**
   * The file that the picture shows: its path, for its title, and its name,
   * for its window. For a file of the tree, its entry. For a file that the
   * tree does not list, only when the image holds the path of its address
   * as is. Else null, and the picture shows no path.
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
 * The picture of the image of a picture file of the tree, or null for each
 * other entry. It shows the label of the link, which is the name of the
 * entry when the alt text shows nothing, and the path and the name of the
 * entry, as the link of the file does. The tree lists no entry whose label
 * hides a secret value, because `find` refuses it.
 */
export function listedPicture(
  part: FileLinkPart,
  image: InlineImage,
): ImagePicture | null {
  const { entry } = part
  if (!isPictureFile(entry)) return null
  return {
    source: image.source,
    address: image.href,
    label: plainLabel(part.label),
    shown: { path: entry.path, name: entry.name },
  }
}

/**
 * The path and the name of the file of `target` that the picture of the
 * image of a file that the tree does not list shows, only when the image
 * holds the path of its address as is, after the decode of its escapes, in
 * its alt text, its address, or its title. The exact-copy filter of the
 * message saw that text, so it hides each secret value of that path. A
 * path that the image writes only in another form, such as with a `%`
 * escape or a character reference, can hold a value that the filter did
 * not see, so the picture then shows no path.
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

/**
 * The label of the image of a file that the tree does not list: its alt
 * text, or, when the alt text shows nothing, the name of the file that
 * the picture shows, else the word for a picture without a name. So the
 * label as text, the box, and the picture show one name.
 */
function unlistedLabel(
  image: InlineImage,
  shown: ImagePicture['shown'],
): AnswerPart[] {
  if (shownText(image.alt).trim() !== '') return labelParts(image.alt)
  return [{ kind: 'text', text: shown?.name ?? pictureCopy.unnamed }]
}

/**
 * The image of a picture file that the tree does not list, where the chat
 * shows stored pictures. The chat finds its stored picture by its message
 * and its address as the agent wrote it, whatever repository folder the
 * chat has now. So an absolute address that the folder of the chat does
 * not hold, as after a change of the repository or while the chat has no
 * folder, keeps its part too, as `absoluteTarget` reads it. Its label is
 * the alt text, as without a tree, or the name that `unlistedLabel` gives.
 * Null for each other image, and for a file that the tree lists but no
 * chat text names, because its label hides a secret value.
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
  if (!isPictureFile(target.entry)) return null
  const shown = shownFile(image, target)
  const label = unlistedLabel(image, shown)
  return {
    kind: 'file-link',
    ...target,
    label,
    picture: {
      source: image.source,
      address: image.href,
      label: plainLabel(label),
      shown,
    },
    listed: false,
  }
}
