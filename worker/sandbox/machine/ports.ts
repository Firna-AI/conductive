import { isRecord } from '../../http'
import { PREVIEW_RELAY_PORT } from '../../../src/shared/previews'
import { ProviderError } from '../errors'
import type {
  CommandResult,
  PortMode,
  PortCredential,
  PrivatePort,
} from '../provider'

export interface MachinePortTransport {
  ensureReady(sandboxId: string): Promise<void>
  credential(sandboxId: string): Promise<PortCredential>
  runRelay(sandboxId: string, targetPort: number): Promise<CommandResult>
  registerIngressAlias(
    sandboxId: string,
    targetPort: number,
    aliasPort: number,
  ): Promise<void>
  origin(sandboxId: string, port: number): string
}

function validPort(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= 65535
  )
}

export async function privatePort(
  transport: MachinePortTransport,
  sandboxId: string,
  port: number,
  mode: PortMode,
): Promise<PrivatePort> {
  if (!validPort(port)) throw new ProviderError('invalid_request', 400)
  await transport.ensureReady(sandboxId)
  const credential = await transport.credential(sandboxId)
  let listeningPort = port
  if (mode === 'localhost') {
    const result = await transport.runRelay(sandboxId, port)
    if (result.exitCode !== 0 || result.timedOut)
      throw new ProviderError('unavailable', 503)
    let value: unknown
    try {
      value = JSON.parse(result.stdout)
    } catch {
      throw new ProviderError('invalid_response', 502)
    }
    if (
      !isRecord(value) ||
      value.targetPort !== port ||
      !validPort(value.listenPort) ||
      value.listenPort === port
    )
      throw new ProviderError('invalid_response', 502)
    listeningPort = value.listenPort
    if (port === PREVIEW_RELAY_PORT)
      await transport.registerIngressAlias(sandboxId, port, listeningPort)
  }
  return { origin: transport.origin(sandboxId, listeningPort), credential }
}
