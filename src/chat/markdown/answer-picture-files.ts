import { isFilePath } from '../../shared/file-path'
import { canMention } from '../../shared/mention-text'
import { fileLinkTarget, type EntryLookup } from '../links/file-targets'
import { agentBlocks, type TextBlock } from './agent-blocks'
import type { InlineImage, InlineText } from './agent-inline'
import { isPictureFile } from './answer-parts'

/**
 * An image of an agent message that the chat can show as a picture of a
 * file of the workspace, as the chat reads it without a tree.
 */
export interface AnswerPictureFile {
  /**
   * The address of the image as the shared parser reads it, which
   * `InlineImage.href` holds: the address as the agent wrote it, before the
   * chat decodes its `%` escapes and drops its line target.
   */
  address: string
  /** The path of the file inside the repository folder. */
  path: string
}

/**
 * Whether a text can hold a Markdown image: each image starts with `![`.
 * So a text without it shows no picture, and it needs no read.
 */
export function mayShowPictures(text: string): boolean {
  return text.includes('![')
}

/**
 * The images of inline text that can show as pictures: each image of the
 * text and of its marks, as `answerParts` reads them. An image in the label
 * of a link or in the alt text of an image shows as text.
 */
function inlineImages(text: InlineText, images: InlineImage[]): void {
  for (const node of text) {
    if (node.kind === 'image') images.push(node)
    else if (node.kind === 'mark') inlineImages(node.nodes, images)
  }
}

/**
 * The images of the blocks where an answer and an open message line show
 * pictures: the paragraphs and the list items, also inside a quote, as
 * `AgentBlocks` and `LineBlocks` give them pictures. A heading and a table
 * cell keep the link of an image, and a code block holds no image.
 */
function blockImages(
  blocks: readonly TextBlock[],
  images: InlineImage[],
): void {
  for (const block of blocks) {
    if (block.kind === 'p') inlineImages(block.text, images)
    else if (block.kind === 'quote') blockImages(block.blocks, images)
    else if (block.kind === 'ul' || block.kind === 'ol')
      for (const item of block.items) blockImages(item.blocks, images)
  }
}

/**
 * A tree that lists each file that a tree can list: each path inside the
 * repository folder with no empty, `.`, or `..` part, which a mention can
 * hold. A read of the file then decides whether the file exists.
 */
const eachFile: EntryLookup = (path, folder) => {
  if (folder || !isFilePath(path) || !canMention(path)) return undefined
  const name = path.slice(path.lastIndexOf('/') + 1)
  return { path, name, kind: 'file', change: null }
}

/**
 * The picture files that the images of an agent message name, once for
 * each address, in the order of the text. The text reads as `agentBlocks`
 * reads it for the chat. Each address reads by the rules of
 * `fileLinkTarget`, with `root`, the repository folder, for an absolute
 * path, as "Pictures in answers" of `file-mentions-answers.md` says. Only
 * the tree is missing, so a path names a file whether it exists or not. A
 * web address, a path outside the repository folder, a folder, and a file
 * that is not a picture name no picture file.
 */
export function answerPictureFiles(
  text: string,
  root: string | null,
): AnswerPictureFile[] {
  if (!mayShowPictures(text)) return []
  const images: InlineImage[] = []
  blockImages(agentBlocks(text), images)
  const files = new Map<string, AnswerPictureFile>()
  for (const { href } of images) {
    const target = files.has(href) ? null : fileLinkTarget(href, eachFile, root)
    if (target && isPictureFile(target.entry))
      files.set(href, { address: href, path: target.entry.path })
  }
  return [...files.values()]
}
