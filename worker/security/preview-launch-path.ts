import { previewLaunchTarget } from '../../src/shared/preview-launch.js'

export const PREVIEW_HANDOFF_PATH = '/.conductive/authorize'

/** Only the existing single-preview GET route can select a navigation cookie. */
export function isPreviewLaunchPath(path: string): boolean {
  return previewLaunchTarget(path) !== null
}
