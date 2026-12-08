import { ProviderError } from '../errors'
import type { PortCredential, PortMode, PrivatePort } from '../provider'
import { privatePort as privateMachinePort } from '../machine/ports'
import { PROVIDER_PORT_COOKIES } from '../port-cookies'
import type { InstaboxContext } from './context'
import { registerIngressAlias } from './environment'
import { portOrigin } from './identity'
import { getMachine } from './operations'
import { readPort } from './parsers'
import { portToken, savePortToken } from './port-tokens'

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
 * Worker publishes the port as private. A port that is already private
 * gives no token again, so the Worker then asks for a new one, unless
 * another caller stored one meanwhile.
 */
async function portCredential(
  context: InstaboxContext,
  machine: string,
  port: number,
): Promise<PortCredential> {
  const stored = await portToken(context, machine, port)
  if (stored) return credential(stored)
  let token = await publish(context, machine, port, false)
  if (!token) {
    const saved = await portToken(context, machine, port)
    if (saved) return credential(saved)
    token = await publish(context, machine, port, true)
  }
  if (!token) throw new ProviderError('invalid_response', 502)
  await savePortToken(context, machine, port, token)
  return credential(token)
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
