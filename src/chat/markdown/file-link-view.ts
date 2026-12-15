import { fileTitle } from '../links/file-opener'
import type { ImagePicture } from './answer-images'
import type { FileLinkPart } from './answer-parts'

/**
 * How chat text draws a Markdown link or image to a file, a `file-link`
 * part, with the texts that it shows:
 *
 * - `label`: the label as text, with no link, for the image of a file that
 *   the tree does not list where no picture shows.
 * - `link`: the link of the file, which opens the file tab, with the path
 *   of the entry and its lines as its title.
 * - `picture`: the picture of the image. `picture.label` is its
 *   alternative text and the label of its box. `title` is the path that
 *   the picture shows, with the lines of the part, or undefined when it
 *   shows none. `name` names its window: the name of the file that it
 *   shows, else its label. Without its picture, as after a failed read,
 *   the image of a file of the tree shows as its link with that title, and
 *   the image of another file shows its label as text.
 */
export type FileLinkView =
  | { kind: 'label' }
  | { kind: 'link'; title: string }
  | {
      kind: 'picture'
      picture: ImagePicture
      title: string | undefined
      name: string
    }

/** The view of the picture of an image. */
export type PictureView = Extract<FileLinkView, { kind: 'picture' }>

/**
 * How the chat draws `part`, as "Pictures in answers" of
 * `file-mentions-answers.md` says. `pictures` tells whether the place of
 * the text shows pictures, as a paragraph or a list item does. A heading,
 * a table cell, and a closed message line show none. The app and the
 * mockups draw each part by this choice, so they show the same view, the
 * same label, and the same title.
 */
export function fileLinkView(
  part: FileLinkPart,
  pictures: boolean,
): FileLinkView {
  const { picture, lines } = part
  if (picture && pictures) {
    const { shown } = picture
    return {
      kind: 'picture',
      picture,
      title: shown
        ? fileTitle({ kind: 'file', path: shown.path }, lines)
        : undefined,
      name: shown?.name ?? picture.label,
    }
  }
  if (!part.listed) return { kind: 'label' }
  return { kind: 'link', title: fileTitle(part.entry, lines) }
}
