import probeServer from './live-preview-probe.mjs?raw'
import {
  PREVIEW_RELAY_PORT,
  PREVIEW_RELAY_PORT_HEADER,
} from '../../src/shared/previews'
import { installImageSoftware } from '../../worker/lifecycle/image-software'
import type { SoftwareRelease } from '../../worker/lifecycle/software-release'
import type { SandboxProvider } from '../../worker/sandbox/provider'
import { CheckError, integer, object } from '../live-input'
import { hostLabel } from './live-basics'
import {
  command,
  commandResult,
  type LiveSandbox,
  probeDirectory,
  upload,
  waitFor,
} from './live-command'
import { attempt, type Facts } from './live-report'
import {
  APP_COOKIE,
  binaryEcho,
  PROBE_AUTHORIZATION,
  probeRequest,
  withAppCookie,
} from './live-requests'

type PreviewSandbox = LiveSandbox & Pick<SandboxProvider, 'privatePort'>

/** The Instabox port cookie, which must never reach the previewed app. */
const PORT_COOKIE = '__Host-instabox_port_auth'

export async function relayListening(
  provider: LiveSandbox,
  id: string,
): Promise<boolean> {
  const result = await commandResult(
    provider,
    id,
    `/usr/bin/python3 -c "import socket; socket.create_connection(('127.0.0.1', ${PREVIEW_RELAY_PORT}), 5).close()"`,
  )
  return result?.exitCode === 0
}

export async function installRelease(
  provider: LiveSandbox,
  id: string,
  software: SoftwareRelease,
  facts: Facts,
): Promise<void> {
  facts.releaseVersion = /^[0-9.]{1,32}$/.test(software.version)
    ? software.version
    : null
  const started = Date.now()
  await command(provider, id, installImageSoftware(software), 'The install')
  facts.installMs = Date.now() - started
  await command(
    provider,
    id,
    'sudo -n systemctl start conductive-preview-relay.socket',
    'The relay socket start',
  )
  facts.relayListening = await relayListening(provider, id)
  if (facts.relayListening !== true)
    throw new CheckError('The preview relay does not listen.')
}

async function startProbe(provider: PreviewSandbox, id: string) {
  await command(provider, id, `rm -f ${probeDirectory}/ports.json`)
  const path = await upload(provider, id, 'live-preview-probe.mjs', probeServer)
  await provider.startCommand(
    id,
    `node=/opt/conductive/current/node/bin/node; test -x "$node" || node=/usr/local/bin/node; exec "$node" ${path} ${probeDirectory}`,
  )
  const ports = await waitFor(
    async () => {
      const result = await commandResult(
        provider,
        id,
        `cat ${probeDirectory}/ports.json`,
      )
      if (result?.exitCode !== 0) return null
      try {
        return object(JSON.parse(result.stdout))
      } catch {
        return null
      }
    },
    'the preview probe',
    60_000,
  )
  return {
    ipv4: integer(ports.ipv4),
    ipv6: integer(ports.ipv6),
    network: integer(ports.network),
  }
}

export async function checkPreview(
  provider: PreviewSandbox,
  id: string,
  facts: Facts,
): Promise<void> {
  const ports = await startProbe(provider, id)
  const relay = await provider.privatePort(id, PREVIEW_RELAY_PORT, 'localhost')
  facts.relayOrigin =
    relay.origin ===
    `https://${PREVIEW_RELAY_PORT}-${hostLabel(id)}.instabox.tech`
  facts.credentialHeaders = Object.keys(relay.credential.headers)
  facts.stripCookies = [...relay.credential.stripCookies]
  const target = (port: number) => ({
    [PREVIEW_RELAY_PORT_HEADER]: String(port),
  })
  const denied = await probeRequest(relay.origin, target(ports.ipv4))
  facts.deniedStatus = denied.status
  // The preview path forwards the app's cookies with the port cookie.
  const relayed = await probeRequest(relay.origin, {
    ...withAppCookie(relay.credential.headers),
    ...target(ports.ipv4),
  })
  facts.relayStatus = relayed.status
  facts.relayMark = relayed.mark
  // The port proxy sends Host 127.0.0.1:<port> and the public name in
  // X-Forwarded-Host. The relay accepts that form for the provider domain.
  facts.relayAccepted = relayed.status === 200 && relayed.mark
  facts.appHostLocal = relayed.host === `localhost:${ports.ipv4}`
  facts.appCookieNames = relayed.cookieNames
  facts.appSawAppCookie = relayed.cookieNames.includes(APP_COOKIE)
  facts.appSawPortCookie = relayed.cookieNames.includes(PORT_COOKIE)
  const ipv6 = await probeRequest(relay.origin, {
    ...relay.credential.headers,
    ...target(ports.ipv6),
  })
  facts.relayIpv6Status = ipv6.status
  facts.relayWebSocket = await attempt(() =>
    binaryEcho(relay.origin, {
      ...relay.credential.headers,
      ...target(ports.ipv4),
    }),
  )
  // The terminal path sends Basic credentials for ttyd with the port cookie.
  // The probe also sends an app cookie, which the facts record.
  const direct = await provider.privatePort(id, ports.network, 'network')
  const plain = await probeRequest(direct.origin, {
    ...withAppCookie(direct.credential.headers),
    Authorization: PROBE_AUTHORIZATION,
  })
  facts.networkStatus = plain.status
  facts.networkHost = plain.host
  facts.networkHostIsPublic = plain.host === new URL(direct.origin).host
  facts.networkHostIsLoopback = plain.host === `127.0.0.1:${ports.network}`
  facts.networkCookieNames = plain.cookieNames
  facts.networkSawPortCookie = plain.cookieNames.includes(PORT_COOKIE)
  facts.networkSawAuthorization = plain.authorization
  facts.networkWebSocket = await attempt(() =>
    binaryEcho(direct.origin, direct.credential.headers),
  )
  const loopback = await provider.privatePort(id, ports.ipv4, 'network')
  const onlyLoopback = await probeRequest(
    loopback.origin,
    loopback.credential.headers,
  )
  facts.loopbackOnlyStatus = onlyLoopback.status
  facts.networkReachesLoopback = onlyLoopback.status === 200
  const failed = [
    [facts.deniedStatus === 401 || facts.deniedStatus === 403, 'denied'],
    [facts.relayOrigin === true, 'origin'],
    [facts.relayAccepted === true, 'relay'],
    [facts.appHostLocal === true, 'host'],
    [facts.appSawAppCookie === true, 'relay app cookie'],
    [facts.appSawPortCookie === false, 'relay port cookie'],
    [facts.relayWebSocket === true, 'relay WebSocket'],
    [facts.networkStatus === 200, 'network'],
    [facts.networkSawAuthorization === true, 'network Authorization'],
    [facts.networkSawPortCookie === false, 'network port cookie'],
    [facts.networkWebSocket === true, 'network WebSocket'],
  ].filter(([ok]) => !ok)
  if (failed.length)
    throw new CheckError(
      `The preview checks failed: ${failed.map(([, name]) => name).join(', ')}.`,
    )
}
