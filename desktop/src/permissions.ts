import type {
  MediaAccessPermissionRequest,
  PermissionCheckHandlerHandlerDetails,
  Session,
} from 'electron'

import { isDesktopAddress } from '../../worker/security/desktop-contract.js'

export interface PermissionSession {
  setPermissionRequestHandler(
    handler: (
      contents: unknown,
      permission: string,
      answer: (allowed: boolean) => void,
      details: MediaAccessPermissionRequest,
    ) => void,
  ): void
  setPermissionCheckHandler(
    handler: (
      contents: unknown,
      permission: string,
      origin: string,
      details: PermissionCheckHandlerHandlerDetails,
    ) => boolean,
  ): void
  setDevicePermissionHandler: Session['setDevicePermissionHandler']
  setDisplayMediaRequestHandler: Session['setDisplayMediaRequestHandler']
}

export function permissionAllowed(
  permission: string,
  main: boolean,
  address: string,
  mediaTypes: readonly string[] = [],
): boolean {
  if (!main) return false
  if (
    permission !== 'clipboard-sanitized-write' &&
    (permission !== 'media' ||
      mediaTypes.length === 0 ||
      !mediaTypes.every((type) => type === 'audio'))
  ) {
    return false
  }
  try {
    return isDesktopAddress(new URL(address))
  } catch {
    return false
  }
}

export function installPermissions(
  session: PermissionSession,
  microphone: { platform: NodeJS.Platform; ask(): Promise<boolean> },
): void {
  session.setPermissionRequestHandler(
    (_contents, permission, answer, details) => {
      const allowed = permissionAllowed(
        permission,
        details.isMainFrame,
        details.requestingUrl,
        details.mediaTypes,
      )
      if (
        !allowed ||
        permission !== 'media' ||
        microphone.platform !== 'darwin'
      ) {
        answer(allowed)
        return
      }
      void microphone.ask().then(answer, () => answer(false))
    },
  )
  session.setPermissionCheckHandler((_contents, permission, origin, details) =>
    permissionAllowed(
      permission,
      details.isMainFrame,
      origin,
      details.mediaType ? [details.mediaType] : [],
    ),
  )
  session.setDevicePermissionHandler(() => false)
  session.setDisplayMediaRequestHandler((_request, answer) => answer({}))
}
