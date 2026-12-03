import { paths } from '../../paths'

/** The tab that each kind of file opens in the centre column. */
export const previewPaths = {
  code: paths.code,
  markdown: paths.markdown,
  image: paths.image,
  'image-not-drawn': paths.imageNotDrawn,
  svg: paths.svg,
  screenshot: paths.imageFromAnswer,
  html: paths.html,
} as const
