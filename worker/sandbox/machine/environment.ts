import environmentSource from './environment.py?raw'
import type { PreviewIngressIdentity } from '../../../src/shared/generated/PreviewIngressIdentity'
import { PREVIEW_INGRESS_PATH } from '../../../src/shared/preview-ingress'
import { shellArgument } from '../../terminal/privileged'
import { ProviderError } from '../errors'
import { ResponseBudget } from './budgets'

interface EnvironmentHelper {
  executePython(
    source: string,
    config: Record<string, unknown>,
    budget: ResponseBudget,
    timeoutSeconds: number,
  ): Promise<void>
}

/** Uploads the env bytes between two root helper calls. */
interface UploadEnvironmentTransport extends EnvironmentHelper {
  uploadFile(
    path: string,
    body: ReadableStream<Uint8Array>,
    sizeBytes: number,
  ): Promise<void>
}

/**
 * Runs the helper as the machine's user with the env bytes on standard input.
 * The helper runs its root steps through sudo with no input.
 */
interface InputEnvironmentTransport extends EnvironmentHelper {
  readonly inputLimit: number
  executePythonWithInput(
    source: string,
    config: Record<string, unknown>,
    budget: ResponseBudget,
    timeoutSeconds: number,
    input: Uint8Array,
  ): Promise<void>
}

export type MachineEnvironmentTransport =
  UploadEnvironmentTransport | InputEnvironmentTransport

export interface MachineEnvironmentIdentity {
  sandboxId: string
  domain: string
}

export async function writeEnvironment(
  transport: MachineEnvironmentTransport,
  identity: MachineEnvironmentIdentity,
  env: Record<string, string>,
): Promise<void> {
  const temporary = `/run/ascii-secrets/.env-${crypto.randomUUID()}`
  const ingress: PreviewIngressIdentity = {
    sandboxId: identity.sandboxId,
    domain: identity.domain,
    aliases: {},
  }
  const config = { temporary, ingressPath: PREVIEW_INGRESS_PATH, ingress }
  const content = Object.entries(env)
    .map(([name, value]) => `export ${shellArgument(`${name}=${value}`)}\n`)
    .join('')
  const bytes = new TextEncoder().encode(content)
  if (
    'executePythonWithInput' in transport &&
    bytes.byteLength > transport.inputLimit
  )
    throw new ProviderError('invalid_request', 400)

  const budget = new ResponseBudget('command')
  try {
    if ('executePythonWithInput' in transport) {
      await transport.executePythonWithInput(
        environmentSource,
        {
          ...config,
          kind: 'environment_write',
          sizeBytes: bytes.byteLength,
          helper: environmentSource,
        },
        budget,
        30,
        bytes,
      )
      return
    }

    await transport.executePython(
      environmentSource,
      { ...config, kind: 'environment_prepare' },
      budget,
      30,
    )
    await transport.uploadFile(
      temporary,
      new Blob([bytes]).stream(),
      bytes.byteLength,
    )
    await transport.executePython(
      environmentSource,
      { ...config, kind: 'environment_commit' },
      budget,
      30,
    )
  } catch (error) {
    // A failed prepare, a killed helper, or a lost stream can leave the
    // temporary file. Run the root cleanup step after a failed guest call.
    await transport
      .executePython(
        environmentSource,
        { ...config, kind: 'environment_cleanup' },
        new ResponseBudget('command'),
        30,
      )
      .catch(() => undefined)
    throw error
  }
}

export async function registerIngressAlias(
  transport: MachineEnvironmentTransport,
  identity: MachineEnvironmentIdentity,
  targetPort: number,
  aliasPort: number,
): Promise<void> {
  const ingress: PreviewIngressIdentity = {
    sandboxId: identity.sandboxId,
    domain: identity.domain,
    aliases: { [String(targetPort)]: aliasPort },
  }
  await transport.executePython(
    environmentSource,
    { kind: 'preview_ingress', ingressPath: PREVIEW_INGRESS_PATH, ingress },
    new ResponseBudget('command'),
    10,
  )
}
