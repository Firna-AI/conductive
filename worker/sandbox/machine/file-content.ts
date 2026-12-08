import { BodyBudgetExceeded } from '../../http/bounded-body'
import { ProviderError } from '../errors'
import type { SandboxFileInfo } from '../provider'
import { CONTROL_BUDGET, ResponseBudget } from './budgets'

export type MachineUser = 'user' | 'root'

/** Provider transport operations needed by the shared machine file readers. */
export interface MachineFileSession {
  stat(
    path: string,
    budget: ResponseBudget,
    user?: MachineUser,
  ): Promise<SandboxFileInfo>
  read(
    path: string,
    budget: ResponseBudget,
    options?: {
      user?: MachineUser
      headers?: Record<string, string>
    },
  ): Promise<Response>
  readRange(
    path: string,
    offset: number,
    count: number,
    budget: ResponseBudget,
  ): Promise<Response>
}

export async function statFile(
  session: MachineFileSession,
  path: string,
  budget: ResponseBudget,
  user: MachineUser = 'root',
): Promise<number> {
  const info = await session.stat(path, budget, user)
  if (info.isDirectory) throw new ProviderError('invalid_request', 400)
  return info.sizeBytes
}

export async function readFileInfo(
  session: MachineFileSession,
  path: string,
  budget: ResponseBudget,
  user: MachineUser = 'root',
): Promise<SandboxFileInfo> {
  return session.stat(path, budget, user)
}

export async function jsonFile(
  session: MachineFileSession,
  path: string,
  budget: ResponseBudget,
): Promise<unknown> {
  let response: Response
  try {
    response = await session.read(path, budget)
  } catch (error) {
    if (error instanceof ProviderError && error.kind === 'not_found')
      return undefined
    throw error
  }
  const bytes = await budget.read(response.body, CONTROL_BUDGET)
  try {
    return JSON.parse(new TextDecoder().decode(bytes))
  } catch {
    throw new ProviderError('invalid_response', 502)
  }
}

export async function fileSlice(
  session: MachineFileSession,
  path: string,
  offset: number,
  count: number,
  budget: ResponseBudget,
): Promise<Uint8Array<ArrayBuffer>> {
  if (!count) return new Uint8Array()
  const response = await session.readRange(path, offset, count, budget)
  const range = response.headers
    .get('Content-Range')
    ?.match(/^bytes (\d+)-(\d+)\/(\d+)$/)
  if (
    response.status !== 206 ||
    !range ||
    Number(range[1]) !== offset ||
    Number(range[2]) >= offset + count ||
    Number(range[3]) <= Number(range[2])
  )
    throw new ProviderError('invalid_response', 502)
  const [start, end, total] = range.slice(1).map(Number)
  if (![start, end, total].every(Number.isSafeInteger) || end < start)
    throw new ProviderError('invalid_response', 502)
  let bytes: Uint8Array<ArrayBuffer>
  try {
    bytes = await budget.read(response.body, count)
  } catch (error) {
    if (error instanceof BodyBudgetExceeded)
      throw new ProviderError('invalid_response', 502)
    throw error
  }
  if (bytes.byteLength !== Number(range[2]) - offset + 1)
    throw new ProviderError('invalid_response', 502)
  return bytes
}

export function base64(bytes: Uint8Array): string {
  const chunks: string[] = []
  for (let offset = 0; offset < bytes.byteLength; offset += 32_768)
    chunks.push(String.fromCharCode(...bytes.subarray(offset, offset + 32_768)))
  return btoa(chunks.join(''))
}
