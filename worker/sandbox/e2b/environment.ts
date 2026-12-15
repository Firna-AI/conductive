import {
  registerIngressAlias as registerMachineIngressAlias,
  writeEnvironment as writeMachineEnvironment,
  type MachineEnvironmentTransport,
} from '../machine/environment'
import type { ResponseBudget } from '../machine/budgets'
import type { E2bContext } from './context'
import { envdSession } from './envd'
import { executePython } from './process'
import { uploadFile } from './files'

function environmentTransport(
  context: E2bContext,
  sandboxId: string,
): Promise<MachineEnvironmentTransport> {
  return envdSession(context, sandboxId).then((session) => ({
    executePython: (
      source: string,
      config: Record<string, unknown>,
      budget: ResponseBudget,
      timeoutSeconds: number,
    ) => executePython(session, source, config, budget, timeoutSeconds),
    uploadFile: (
      path: string,
      body: ReadableStream<Uint8Array>,
      sizeBytes: number,
    ) => uploadFile(session, path, body, sizeBytes),
  }))
}

export async function writeEnvironment(
  context: E2bContext,
  sandboxId: string,
  env: Record<string, string>,
): Promise<void> {
  await writeMachineEnvironment(
    await environmentTransport(context, sandboxId),
    { sandboxId, domain: context.domain },
    env,
  )
}

export async function registerIngressAlias(
  context: E2bContext,
  sandboxId: string,
  targetPort: number,
  aliasPort: number,
): Promise<void> {
  await registerMachineIngressAlias(
    await environmentTransport(context, sandboxId),
    { sandboxId, domain: context.domain },
    targetPort,
    aliasPort,
  )
}
