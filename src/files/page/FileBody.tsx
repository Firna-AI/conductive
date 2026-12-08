import { useEffect, useState } from 'react'
import { File, FileBox, ImageOff } from 'lucide-react'
import { CodeView, type MarkedLines } from '../code/CodeView'
import type { MarkdownParser } from '../markdown/markdown-document'
import { MarkdownView } from '../markdown/MarkdownView'
import { splitPath, type FileMode } from '../navigation'
import { isMarkdown } from '../code/file-kind'
import { ActionButton } from '../ui/actions'
import { EmptyState } from '../ui/EmptyState'
import { LoadingFile, ReadError } from '../ui/FileStates'
import {
  decodePicture,
  drawingSize,
  type DecodedPicture,
} from './decode-picture'
import { isDrawing, type FileView } from './file-view'
import type { ShownFile } from './use-shown-file'
import { PictureInTab } from './ZoomablePicture'

/** A file that the page does not show, with its download. */
function DownloadToOpen(props: { onDownload?: () => void }) {
  return (
    <EmptyState
      action={
        props.onDownload ? (
          <ActionButton onPress={props.onDownload}>Download</ActionButton>
        ) : undefined
      }
      body="It is a binary file."
      icon={FileBox}
      title="Download this file to open it"
    />
  )
}

/**
 * An SVG drawing that the browser cannot draw. Its text still shows under
 * Source, so the page points there in place of a download.
 */
function DrawingNotShown() {
  return (
    <EmptyState
      body="Select Source to see its text."
      icon={ImageOff}
      title="This drawing cannot show"
    />
  )
}

/** The last decode, with the address that it decoded. */
interface Outcome {
  address: string
  decoded: DecodedPicture
}

/**
 * The picture of an image file, with the layout of the shared
 * `ImageView`: in the middle of the page, at its own size or smaller, so
 * that it fits the page, over its zoom bar. The page shows the picture once
 * the browser knows its size, and a new address keeps the last picture on
 * screen until then. Bytes that the browser cannot draw show the download
 * of the file. A `drawing`, an SVG file, stays smooth at each zoom and
 * takes `drawingSize` when the browser gives it no size. When the browser
 * cannot draw it, it points to its source if `sourceShows`, and else offers
 * the download.
 */
function Picture(props: {
  address: string
  name: string
  drawing: boolean
  sourceShows: boolean
  onDownload?: () => void
}) {
  const { address, drawing } = props
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  useEffect(
    () =>
      decodePicture(
        address,
        (decoded) => setOutcome({ address, decoded }),
        drawing ? drawingSize : undefined,
      ),
    [address, drawing],
  )
  if (outcome?.decoded.status === 'drawn') {
    return (
      <PictureInTab
        picture={{
          address: outcome.address,
          name: props.name,
          size: outcome.decoded.size,
          smooth: drawing,
        }}
      />
    )
  }
  if (outcome?.address !== address) return <LoadingFile />
  if (drawing && props.sourceShows) return <DrawingNotShown />
  return <DownloadToOpen onDownload={props.onDownload} />
}

/**
 * The content of a file page: a picture, rendered Markdown, or text with
 * line numbers. The diff page shows its Preview of a Markdown file with it
 * too. The text views show the view text, without a leading byte order
 * mark. `name` is the file name of the label of the path, which names the
 * picture.
 */
export function FileContent(props: {
  path: string
  view: FileView
  name: string
  mode: FileMode
  /** The lines that the text view shows in view and marked. */
  lines?: MarkedLines | null
  /** Source shows the text of the file, such as the text of an SVG file. */
  sourceShows?: boolean
  onDownload?: () => void
  /**
   * Parses Markdown on the calling thread, for a static render. Without
   * it, a module worker parses the Markdown of the file.
   */
  markdownParser?: MarkdownParser
}) {
  const { view } = props
  if (view.kind === 'picture') {
    return (
      <Picture
        address={view.address}
        drawing={isDrawing(props.path)}
        name={props.name}
        sourceShows={props.sourceShows === true}
        onDownload={props.onDownload}
      />
    )
  }
  if (view.kind === 'binary') {
    return <DownloadToOpen onDownload={props.onDownload} />
  }
  if (view.viewText === '')
    return <EmptyState icon={File} title="This file is empty" />
  if (isMarkdown(props.path) && props.mode === 'preview') {
    return <MarkdownView parser={props.markdownParser} text={view.viewText} />
  }
  return (
    <CodeView
      marked={props.lines}
      name={splitPath(props.path).name}
      text={view.viewText}
    />
  )
}

/**
 * The file that a page reads, under the header of the page: the failure of
 * its read with Try again, the file as `FileContent` shows it, or the wait
 * while it reads.
 */
export function ShownFileContent(props: {
  file: ShownFile
  path: string
  name: string
  mode: FileMode
  /** The lines that the text view shows in view and marked. */
  lines?: MarkedLines | null
  onDownload?: () => void
}) {
  const { state, view, text, retry } = props.file
  if (state?.status === 'failed' && state.error.kind !== 'aborted') {
    return <ReadError error={state.error} onRetry={retry} subject="file" />
  }
  if (!view) return <LoadingFile />
  return (
    <FileContent
      lines={props.lines}
      mode={props.mode}
      name={props.name}
      onDownload={props.onDownload}
      path={props.path}
      sourceShows={text !== null}
      view={view}
    />
  )
}
