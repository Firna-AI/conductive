import { ProviderError } from '../errors'
import type { PortCredential, PortMode, PrivatePort } from '../provider'
import { privatePort as privateMachinePort } from '../machine/ports'
import { PROVIDER_PORT_COOKIES } from '../port-cookies'
import type { InstaboxContext } from './context'
import { registerIngressAlias } from './environment'
import { pendingOperation } from './errors'
import { portOrigin } from './identity'
import { getMachine } from './operations'
import { readPort } from './parsers'
import { claimPortToken, portToken, savePortToken } from './port-tokens'

/** The cookie of a private port. The proxies strip it both ways. */
export const INSTABOX_PORT_COOKIE = PROVIDER_PORT_COOKIES.instabox

function credential(token: string): PortCredential {
  return {
    headers: { Cookie: `${INSTABOX_PORT_COOKIE}=${token}` },
    stripCookies: [INSTABOX_PORT_COOKIE],
    stripHeaders: [],
    stripQueryParameters: ['_token'],
  }
}

async function publish(
  context: InstaboxContext,
  machine: string,
  port: number,
  rotateToken: boolean,
): Promise<string | null> {
  const reply = await context.control.json(
    { operation: 'publishPort', machineId: machine },
    {
      body: {
        port,
        access: 'private',
        ...(rotateToken ? { rotateToken: true } : {}),
      },
    },
  )
  return readPort(reply.value, machine, port).token
}

/**
 * The token of a private port. A stored token needs no call. Otherwise the
 * caller claims the port, and only the claimant publishes it as private and
 * saves the token. A port that is already private gives no token again, so
 * the claimant then asks for a new one. Each other caller reads the saved
 * token, or gets 503 while the claim lasts and tries again.
 */
async function portCredential(
  context: InstaboxContext,
  machine: string,
  port: number,
): Promise<PortCredential> {
  const stored = await portToken(context, machine, port)
  if (stored) return credential(stored)
  const claim = await claimPortToken(context, machine, port)
  if (claim) {
    const token =
      (await publish(context, machine, port, false)) ??
      (await publish(context, machine, port, true))
    if (!token) throw new ProviderError('invalid_response', 502)
    if (await savePortToken(context, machine, port, claim, token))
      return credential(token)
  }
  const saved = await portToken(context, machine, port)
  return saved ? credential(saved) : pendingOperation()
}

/**
 * A private port of a running machine. The Worker never installs the port
 * agent of Instabox. Localhost mode keeps the port, and
 * the preview relay registers that port as its own alias.
 */
export async function privatePort(
  context: InstaboxContext,
  sandboxId: string,
  port: number,
  mode: PortMode,
): Promise<PrivatePort> {
  return privateMachinePort(
    {
      async ensureReady(id) {
        const machine = await getMachine(context, id)
        if (machine.state !== 'running' || !machine.ready)
          throw new ProviderError('conflict', 409)
      },
      credential: (id, requested) => portCredential(context, id, requested),
      registerIngressAlias: (id, targetPort, aliasPort) =>
        registerIngressAlias(context, id, targetPort, aliasPort),
      origin: portOrigin,
    },
    sandboxId,
    port,
    mode,
  )
}
