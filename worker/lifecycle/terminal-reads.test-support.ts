import { isRecord } from '../http'
import {
  TERMINAL_RUNTIME_VIEW,
  TERMINAL_SUPPORT_FILE,
} from '../terminal/scripts'
import type { backendFixture } from './backend-test-support'
import { RESTART_COMMAND } from './software-restart'

/** The marker in the sandbox that says whether ttyd opens several shells. */
export const TERMINAL_MARKER_PATH = `${TERMINAL_RUNTIME_VIEW}/${TERMINAL_SUPPORT_FILE}`

/**
 * Serves the terminal files that the refresh after a restart of the app's
 * software reads: the password from the fake provider, and the support
 * marker with the given content. `fail` makes one read fail, or makes the
 * restart command report a terminal service with no marker. Gives the path
 * of each file read.
 */
export function terminalReads(
  fixture: Awaited<ReturnType<typeof backendFixture>>,
  marker: string,
  fail?: 'password' | 'marker' | 'missing marker',
) {
  const reads: string[] = []
  const fetch = fixture.runtime.dependencies.fetch
  fixture.runtime.dependencies.fetch = async (request) => {
    const url = new URL(request.url)
    const path = url.searchParams.get('path')
    if (fail === 'missing marker' && url.pathname.endsWith('/commands')) {
      const response = await fetch(request)
      const body: unknown = await request.clone().json()
      if (isRecord(body) && body.command === RESTART_COMMAND)
        return Response.json({
          ok: true,
          type: 'command.finished',
          exitCode: 0,
          stdout: '',
          stderr:
            'conductive: the terminal service did not restart or its support check failed\n',
          timedOut: false,
        })
      return response
    }
    if (url.pathname.endsWith('/files') && path) {
      reads.push(path)
      if (
        ((fail === 'marker' || fail === 'missing marker') &&
          path === TERMINAL_MARKER_PATH) ||
        (fail === 'password' && path.endsWith('/password'))
      )
        return Response.json(
          {
            ok: false,
            code: fail === 'missing marker' ? 'not_found' : 'unavailable',
          },
          { status: fail === 'missing marker' ? 404 : 503 },
        )
      if (path === TERMINAL_MARKER_PATH)
        return Response.json({
          ok: true,
          type: 'file.read',
          success: true,
          path,
          size: marker.length,
          encoding: 'base64',
          content: btoa(marker),
        })
    }
    return fetch(request)
  }
  return reads
}
