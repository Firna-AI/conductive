import { ProviderError } from '../errors'
import {
  registerIngressAlias as registerMachineIngressAlias,
  writeEnvironment as writeMachineEnvironment,
  type MachineEnvironmentIdentity,
  type MachineEnvironmentTransport,
} from '../machine/environment'
import type { InstaboxContext } from './context'
import { hostLabel, INSTABOX_PORT_DOMAIN } from './identity'
import { InstaboxGuest } from './process'

/** Instabox takes at most 1 MiB of command input. */
const INPUT_LIMIT = 1_048_576

/**
 * An input transport: one guest call writes the env file, because each guest
 * call costs about 2 seconds. The root helper reads the env bytes from the
 * command input, so they enter neither the arguments nor the output of a
 * process.
 */
function environmentTransport(
  context: InstaboxContext,
  sandboxId: string,
): MachineEnvironmentTransport {
  const guest = new InstaboxGuest(context, sandboxId)
  return {
    executePython: (source, config, budget, timeoutSeconds) =>
      guest.execute(source, config, budget, timeoutSeconds),
    async executePythonWithInput(
      source,
      config,
      budget,
      timeoutSeconds,
      input,
    ) {
      if (input.byteLength > INPUT_LIMIT)
        throw new ProviderError('invalid_request', 400)
      await guest.execute(
        source,
        config,
        budget,
        timeoutSeconds,
        'root',
        new TextDecoder().decode(input),
      )
    },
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
