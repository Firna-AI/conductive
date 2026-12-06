import {
  DESKTOP_ORIGIN,
  isDesktopAddress,
} from '../../worker/security/desktop-contract.js'
import { isPreviewLaunchPath } from '../../worker/security/preview-launch-path.js'
import { INVITE_CODE_PARAMETER } from '../../src/shared/waitlist.ts'

export type Navigation =
  | { action: 'allow' | 'drop' }
  | { action: 'sign-in'; inviteCode?: string }
  | { action: 'download' | 'external' | 'load' | 'preview'; url: string }

export type NavigationSource = 'trusted-main' | 'untrusted'

interface NavigationFrame {
  readonly url: string
}
interface NavigationEvent {
  url: string
  frame: NavigationFrame | null
  initiator?: NavigationFrame | null
  preventDefault(): void
}

const downloadPath = /^\/api\/orgs\/[^/]+\/workspaces\/[^/]+\/files\/download$/

export function isDownloadAddress(url: URL, appOrigin: string): boolean {
  if (
    url.username ||
    url.password ||
    url.origin !== appOrigin ||
    url.hash ||
    !downloadPath.test(url.pathname)
  )
    return false
  const parameters = [...url.searchParams.keys()]
  return (
    parameters.length === 1 &&
    parameters[0] === 'path' &&
    url.searchParams.getAll('path').length === 1
  )
}

export interface NavigationHost {
  readonly mainFrame: NavigationFrame
  on(
    event: 'will-navigate' | 'will-redirect' | 'will-frame-navigate',
    listener: (event: NavigationEvent) => void,
  ): unknown
  on(
    event: 'will-attach-webview',
    listener: (event: { preventDefault(): void }) => void,
  ): unknown
  setWindowOpenHandler(
    handler: (details: { url: string }) => { action: 'deny' },
  ): unknown
}

/** External HTTP links never replace the trusted bundled main frame. */
export function navigationTarget(
  address: string,
  appOrigin: string,
  source: NavigationSource,
  popup = false,
): Navigation {
  let url: URL
  try {
    url = new URL(address)
  } catch {
    return { action: 'drop' }
  }
  if (url.username || url.password) return { action: 'drop' }
  if (
    (isDesktopAddress(url) || url.origin === appOrigin) &&
    source !== 'trusted-main'
  ) {
    return { action: 'drop' }
  }
  if (
    (isDesktopAddress(url) || url.origin === appOrigin) &&
    url.pathname === '/api/auth/github'
  ) {
    const inviteCode = url.searchParams.get(INVITE_CODE_PARAMETER)
    return inviteCode === null
      ? { action: 'sign-in' }
      : { action: 'sign-in', inviteCode }
  }
  if (isDesktopAddress(url)) {
    return popup ? { action: 'load', url: url.href } : { action: 'allow' }
  }
  if (!['http:', 'https:'].includes(url.protocol)) return { action: 'drop' }
  if (isDownloadAddress(url, appOrigin))
    return popup ? { action: 'drop' } : { action: 'download', url: url.href }
  if (url.origin === appOrigin && isPreviewLaunchPath(url.pathname))
    return { action: popup ? 'load' : 'preview', url: url.href }
  if (url.origin === appOrigin && !url.pathname.startsWith('/api/')) {
    return {
      action: 'load',
      url: DESKTOP_ORIGIN + url.pathname + url.search + url.hash,
    }
  }
  return { action: 'external', url: url.href }
}

export function installNavigation(
  contents: NavigationHost,
  appOrigin: string,
  dependencies: {
    load(url: string): Promise<unknown>
    external(url: string): Promise<unknown>
    signIn(inviteCode?: string): Promise<unknown>
    preview(url: string): Promise<unknown>
    download(url: string): Promise<unknown>
    warn(error: unknown): void
  },
): void {
  const source = (
    initiator: NavigationFrame | null | undefined,
  ): NavigationSource => {
    if (!initiator || initiator !== contents.mainFrame) return 'untrusted'
    try {
      return isDesktopAddress(new URL(initiator.url))
        ? 'trusted-main'
        : 'untrusted'
    } catch {
      return 'untrusted'
    }
  }
  const apply = (result: Navigation) => {
    if (result.action === 'external')
      void dependencies.external(result.url).catch(dependencies.warn)
    if (result.action === 'load')
      void dependencies.load(result.url).catch(dependencies.warn)
    if (result.action === 'sign-in')
      void dependencies.signIn(result.inviteCode).catch(dependencies.warn)
    if (result.action === 'preview')
      void dependencies.preview(result.url).catch(dependencies.warn)
    if (result.action === 'download')
      void dependencies.download(result.url).catch(dependencies.warn)
  }
  contents.on('will-navigate', (event) => {
    const result = navigationTarget(
      event.url,
      appOrigin,
      source(event.initiator),
    )
    if (result.action !== 'allow') {
      event.preventDefault()
      if (result.action === 'download' && event.frame !== contents.mainFrame)
        return
      apply(result)
    }
  })
  contents.on('will-redirect', (event) => {
    // Child documents can follow redirects inside their own frame.
    if (event.frame && event.frame !== contents.mainFrame) return
    const result = navigationTarget(
      event.url,
      appOrigin,
      source(event.initiator),
    )
    if (result.action !== 'allow') {
      event.preventDefault()
      // A redirect is not a user navigation and must never start a download.
      if (result.action === 'download') return
      apply(result)
    }
  })
  contents.on('will-frame-navigate', (event) => {
    if (event.frame === contents.mainFrame) return
    // A frame may load its own content, but cannot replace the main document.
    if (event.url.startsWith('conductive:')) event.preventDefault()
  })
  contents.on('will-attach-webview', (event) => event.preventDefault())
  contents.setWindowOpenHandler(({ url }) => {
    // Referrers do not identify a source frame. Native popups are untrusted.
    apply(navigationTarget(url, appOrigin, 'untrusted', true))
    return { action: 'deny' }
  })
}
