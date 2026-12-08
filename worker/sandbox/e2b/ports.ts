import { PREVIEW_RELAY_PORT } from '../../../src/shared/previews'
import {
  E2B_PRIVATE_HEADER_NAMES,
  E2B_PRIVATE_HEADERS,
} from '../../../src/shared/preview-ingress'
import { ProviderError } from '../errors'
import type { PortMode, PrivatePort } from '../provider'
import { privatePort as privateMachinePort } from '../machine/ports'
import type { E2bContext } from './context'
import { runSupervised } from './commands'
import { registerIngressAlias } from './environment'
import { getSandbox } from './lifecycle'
import { sandboxSegment } from '../machine/identity'
import { trafficToken } from './traffic-tokens'

export async function privatePort(
  context: E2bContext,
  sandboxId: string,
  port: number,
  mode: PortMode,
): Promise<PrivatePort> {
  return privateMachinePort(
    {
      async ensureReady(id) {
        const sandbox = await getSandbox(context, id)
        if (sandbox.state !== 'ready') throw new ProviderError('conflict', 409)
      },
      async credential(id) {
        const token = await trafficToken(context, id)
        if (!token) throw new ProviderError('unavailable', 503)
        return {
          headers: { [E2B_PRIVATE_HEADER_NAMES.trafficToken]: token },
          stripHeaders: E2B_PRIVATE_HEADERS,
          stripCookies: [],
          stripQueryParameters: [],
        }
      },
      runRelay(id, targetPort) {
        return runSupervised(
          context,
          id,
          `systemctl start conductive-e2b-port-relay.service && /usr/bin/python3 /run/conductive-e2b/port-relay.py ensure ${targetPort}`,
          10,
          'root',
        )
      },
      registerIngressAlias(id, targetPort, aliasPort) {
        if (targetPort !== PREVIEW_RELAY_PORT) return Promise.resolve()
        return registerIngressAlias(context, id, targetPort, aliasPort)
      },
      origin(id, listeningPort) {
        return `https://${listeningPort}-${sandboxSegment(id)}.${context.domain}`
      },
    },
    sandboxId,
    port,
    mode,
  )
}
