import { FileCode } from 'lucide-react'
import { branchPictures, splitPath } from '../../fixtures/files'
import { FlowDiagram } from '../../fixtures/flowDiagram'
import {
  flowDiagramLines,
  flowDiagramSize,
  flowDiagramSource,
} from '../../fixtures/flowDiagramSource'
import { imageView } from '../../entries/components/files/ImageView.mockup'
import { pictureZoomBar } from '../../entries/components/files/PictureZoomBar.mockup'
import { emptyState } from '../../entries/components/common/EmptyState.mockup'
import { CodeView } from './CodeView'
import type { FileSpec } from './fileSpecs'

/**
 * The views of the tab of the SVG drawing: its picture, its source, and the
 * state of a drawing that the browser cannot draw.
 */
export type SvgView = 'svg' | 'svg-source' | 'svg-not-drawn'

/**
 * The tab of the SVG drawing of the branch in each of its views. It has the
 * switch of a Markdown file, and it starts in Preview. Preview shows the
 * drawing as a picture, at its own size or smaller, with the zoom bar of
 * each picture. Source shows the text in the colours of SVG, with its line
 * count, as a code file does. A drawing that the browser cannot draw shows
 * a state that points to Source. Copy gives the text in both views, because
 * the file is text. Expand shows on desktop, which gives `expandTo`, and
 * leads nowhere, because the catalogue draws the large window of
 * checkout-mobile.png only.
 */
export function svgSpec(view: SvgView, expandTo: string | undefined): FileSpec {
  const file = { path: branchPictures.diagram, icon: FileCode }
  if (view === 'svg-source') {
    return {
      ...file,
      mode: 'source',
      meta: `${flowDiagramLines} lines`,
      content: (
        <CodeView code={flowDiagramSource} path={branchPictures.diagram} />
      ),
    }
  }
  if (view === 'svg-not-drawn') {
    return {
      ...file,
      mode: 'preview',
      content: (
        <emptyState.Component
          body="Select Source to see its text."
          icon="image-off"
          moklyInstance="svg-not-drawn"
          title="This drawing cannot show"
        />
      ),
    }
  }
  return {
    ...file,
    mode: 'preview',
    content: (
      <imageView.Component
        bar={
          <pictureZoomBar.Component
            expand={expandTo !== undefined}
            fitted
            moklyInstance="picture-zoom-bar"
            scale={1}
          />
        }
        moklyInstance="image-view"
        size={flowDiagramSize}
      >
        <FlowDiagram label={splitPath(branchPictures.diagram).name} />
      </imageView.Component>
    ),
  }
}
