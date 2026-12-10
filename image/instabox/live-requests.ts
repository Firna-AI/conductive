import WebSocket from 'ws'

import { PREVIEW_RELAY_MARK_HEADER } from '../../src/shared/previews'
import { readBoundedJson } from '../../worker/http/bounded-body'
import { CheckError, object } from '../live-input'

export interface ProbeReply {
  status: number
  mark: boolean
  host: string | null
  cookieNames: string[]
  authorization: boolean | null
}

/** An app cookie of the probes. The probe server reports only its name. */
export const APP_COOKIE = 'cnd_live_app'

/** The Basic credential that the terminal path sends to ttyd, with no secret. */
export const PROBE_AUTHORIZATION = `Basic ${btoa('conductive:live-probe')}`

/**
 * The headers of a port credential with an app cookie before the port
 * cookie, as the preview proxy joins them.
 */
export function withAppCookie(
  headers: Readonly<Record<string, string>>,
): Record<string, string> {
  const cookie = `${APP_COOKIE}=1`
  return {
    ...headers,
    Cookie: headers.Cookie ? `${cookie}; ${headers.Cookie}` : cookie,
  }
}

function names(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter(
        (name): name is string =>
          typeof name === 'string' && /^[A-Za-z0-9_.-]{1,64}$/.test(name),
      )
    : []
}

/** One request to the probe server. It keeps the status and safe facts. */
export async function probeRequest(
  origin: string,
  headers: Readonly<Record<string, string>>,
): Promise<ProbeReply> {
  const response = await fetch(`${origin}/probe`, {
    headers,
    redirect: 'manual',
    signal: AbortSignal.timeout(30_000),
  })
  const mark = response.headers.get(PREVIEW_RELAY_MARK_HEADER) === '1'
  if (response.status !== 200) {
    await response.body?.cancel().catch(() => undefined)
    return {
      status: response.status,
      mark,
      host: null,
      cookieNames: [],
      authorization: null,
    }
  }
  const value = object(await readBoundedJson(response.body, 4096))
  if (value.marker !== 'cnd-live-preview')
    throw new CheckError('A preview reply came from another server.')
  return {
    status: 200,
    mark,
    host:
      typeof value.host === 'string' &&
      /^[A-Za-z0-9.:[\]-]{1,253}$/.test(value.host)
        ? value.host
        : null,
    cookieNames: names(value.cookieNames),
    authorization:
      typeof value.authorization === 'boolean' ? value.authorization : null,
  }
}

/** A binary WebSocket echo through a private port. */
export async function binaryEcho(
  origin: string,
  headers: Readonly<Record<string, string>>,
): Promise<boolean> {
  const url = new URL('/socket', origin)
  url.protocol = 'wss:'
  const expected = Buffer.from([0, 255, 128, 1])
  return new Promise<boolean>((resolve, reject) => {
    const socket = new WebSocket(url.href, {
      headers: { ...headers },
      handshakeTimeout: 30_000,
    })
    const deadline = setTimeout(() => {
      socket.terminate()
      reject(new CheckError('The preview WebSocket did not answer.'))
    }, 30_000)
    socket.once('open', () => socket.send(expected))
    socket.once('unexpected-response', (_request, response) => {
      clearTimeout(deadline)
      socket.terminate()
      reject(
        new CheckError(
          `The preview WebSocket got status ${response.statusCode ?? 0}.`,
        ),
      )
    })
    socket.once('error', () => {
      clearTimeout(deadline)
      reject(new CheckError('The preview WebSocket failed.'))
    })
    socket.once('message', (data, binary) => {
      clearTimeout(deadline)
      socket.terminate()
      resolve(binary && Buffer.isBuffer(data) && data.equals(expected))
    })
  })
}
