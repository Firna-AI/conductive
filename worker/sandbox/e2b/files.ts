import { isRecord } from '../../http'
import { ProviderError } from '../errors'
import { fileWriteBody } from './file-write-body'
import type { SandboxFileRead } from '../provider'
import { CONTROL_BUDGET, ResponseBudget } from '../machine/budgets'
import type { E2bContext } from './context'
import { envdSession, type EnvdSession } from './envd'
import { invalidResponse } from './errors'
import { readFileInfo } from '../machine/file-content'
import { readFile as readMachineFile } from '../machine/files'
import fileWriteSource from './file-write.py?raw'
import { executePython } from './process'

export async function fileInfo(
  context: E2bContext,
  sandboxId: string,
  path: string,
) {
  return readFileInfo(
    await envdSession(context, sandboxId),
    path,
    new ResponseBudget('sandbox'),
    'user',
  )
}

export async function readFile(
  context: E2bContext,
  sandboxId: string,
  path: string,
  maxBytes: number,
): Promise<SandboxFileRead> {
  return readMachineFile(await envdSession(context, sandboxId), path, maxBytes)
}

export async function writeFile(
  context: E2bContext,
  sandboxId: string,
  path: string,
  body: ReadableStream<Uint8Array>,
  sizeBytes: number,
): Promise<void> {
  let session: EnvdSession | undefined
  const directory = path.slice(0, path.lastIndexOf('/') + 1)
  const temporary = `${directory}.conductive-upload-${crypto.randomUUID()}`
  const config = { path, temporary }
  const budget = new ResponseBudget('command')
  try {
    if (!Number.isSafeInteger(sizeBytes) || sizeBytes < 0)
      throw new ProviderError('invalid_request', 400)
    session = await envdSession(context, sandboxId)
    await executePython(
      session,
      fileWriteSource,
      { ...config, kind: 'file_write_prepare' },
      budget,
      30,
      'user',
    )
    await uploadFile(session, temporary, body, sizeBytes)
    await executePython(
      session,
      fileWriteSource,
      { ...config, kind: 'file_write_commit' },
      budget,
      30,
      'user',
    )
  } catch (error) {
    await body.cancel().catch(() => undefined)
    if (session)
      await executePython(
        session,
        fileWriteSource,
        { ...config, kind: 'file_write_cleanup' },
        new ResponseBudget('command'),
        30,
        'user',
      ).catch(() => undefined)
    throw error
  }
}

export async function uploadFile(
  session: EnvdSession,
  path: string,
  body: ReadableStream<Uint8Array>,
  sizeBytes: number,
): Promise<void> {
  let transfer: ReturnType<typeof fileWriteBody> | undefined
  try {
    if (!Number.isSafeInteger(sizeBytes) || sizeBytes < 0)
      throw new ProviderError('invalid_request', 400)
    transfer = fileWriteBody(body, sizeBytes)
    const budget = new ResponseBudget('sandbox')
    const response = await session.send({ operation: 'write', path }, budget, {
      user: 'user',
      body: transfer.body,
      headers: { 'Content-Type': 'application/octet-stream' },
    })
    const bytes = await budget.read(response.body, CONTROL_BUDGET)
    let value: unknown
    try {
      value = JSON.parse(new TextDecoder().decode(bytes))
    } catch {
      return invalidResponse()
    }
    if (
      !Array.isArray(value) ||
      value.length !== 1 ||
      !isRecord(value[0]) ||
      value[0].path !== path ||
      value[0].type !== 'file'
    )
      return invalidResponse()
    if (!transfer.complete()) throw new ProviderError('unavailable', 503)
  } catch (error) {
    await (transfer ? transfer.cancel() : body.cancel()).catch(() => undefined)
    throw error
  }
}
