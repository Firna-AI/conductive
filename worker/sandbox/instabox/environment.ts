import { BodyBudgetExceeded, readBoundedBody } from '../../http/bounded-body'
import { ProviderError } from '../errors'
import { ResponseBudget } from '../machine/budgets'
import {
  registerIngressAlias as registerMachineIngressAlias,
  writeEnvironment as writeMachineEnvironment,
  type MachineEnvironmentIdentity,
  type MachineEnvironmentTransport,
} from '../machine/environment'
import type { InstaboxContext } from './context'
import fileInputSource from './file-input.py?raw'
import { hostLabel, INSTABOX_PORT_DOMAIN } from './identity'
import { InstaboxGuest } from './process'

/** Instabox takes at most 1 MiB of command input. */
const INPUT_LIMIT = 1_048_576

/**
 * Writes bytes to a file that a root helper made for the machine's user,
 * through the command input. The bytes enter neither the
 * arguments nor the output of a process.
 */
async function writeInput(
  guest: InstaboxGuest,
  path: string,
  body: ReadableStream<Uint8Array>,
  sizeBytes: number,
): Promise<void> {
  if (
    !Number.isSafeInteger(sizeBytes) ||
    sizeBytes < 0 ||
    sizeBytes > INPUT_LIMIT
  ) {
    await body.cancel().catch(() => undefined)
    throw new ProviderError('invalid_request', 400)
  }
  let text: string
  try {
    const bytes = await readBoundedBody(body, sizeBytes)
    if (bytes.byteLength !== sizeBytes) throw new BodyBudgetExceeded()
    text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(
      bytes,
    )
  } catch {
    throw new ProviderError('invalid_request', 400)
  }
  await guest.execute(
    fileInputSource,
    { kind: 'file_input', path, sizeBytes },
    new ResponseBudget('command'),
    30,
    'user',
    text,
  )
}

function environmentTransport(
  context: InstaboxContext,
  sandboxId: string,
): MachineEnvironmentTransport {
  const guest = new InstaboxGuest(context, sandboxId)
  return {
    executePython: (source, config, budget, timeoutSeconds) =>
      guest.execute(source, config, budget, timeoutSeconds),
    uploadFile: (path, body, sizeBytes) =>
      writeInput(guest, path, body, sizeBytes),
  }
}

/** The ingress identity of the preview relay: the host of the port URLs. */
function ingressIdentity(sandboxId: string): MachineEnvironmentIdentity {
  return { sandboxId: hostLabel(sandboxId), domain: INSTABOX_PORT_DOMAIN }
}

export async function writeEnvironment(
  context: InstaboxContext,
  sandboxId: string,
  env: Record<string, string>,
): Promise<void> {
  await writeMachineEnvironment(
    environmentTransport(context, sandboxId),
    ingressIdentity(sandboxId),
    env,
  )
}

export async function registerIngressAlias(
  context: InstaboxContext,
  sandboxId: string,
  targetPort: number,
  aliasPort: number,
): Promise<void> {
  await registerMachineIngressAlias(
    environmentTransport(context, sandboxId),
    ingressIdentity(sandboxId),
    targetPort,
    aliasPort,
  )
}
