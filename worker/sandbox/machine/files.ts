import { BodyBudgetExceeded } from '../../http/bounded-body'
import { ProviderError } from '../errors'
import type { SandboxFileRead } from '../provider'
import { ResponseBudget } from './budgets'
import { base64, statFile, type MachineFileSession } from './file-content'

export async function readFile(
  session: MachineFileSession,
  path: string,
  maxBytes: number,
): Promise<SandboxFileRead> {
  const size = await statFile(
    session,
    path,
    new ResponseBudget('sandbox'),
    'user',
  )
  if (size > maxBytes)
    return { kind: 'too_large', sizeBytes: size, limitBytes: maxBytes }
  try {
    const budget = new ResponseBudget('file', maxBytes)
    const response = await session.read(path, budget, { user: 'user' })
    const bytes = await budget.read(response.body)
    return {
      kind: 'file',
      file: {
        path,
        sizeBytes: bytes.byteLength,
        encoding: 'base64',
        content: base64(bytes),
      },
    }
  } catch (error) {
    if (
      !(error instanceof ProviderError) &&
      !(error instanceof BodyBudgetExceeded)
    )
      throw error
    try {
      const currentSize = await statFile(
        session,
        path,
        new ResponseBudget('sandbox'),
        'user',
      )
      if (currentSize > maxBytes)
        return {
          kind: 'too_large',
          sizeBytes: currentSize,
          limitBytes: maxBytes,
        }
    } catch (metadataError) {
      if (
        error instanceof BodyBudgetExceeded ||
        !(metadataError instanceof ProviderError)
      )
        throw metadataError
    }
    if (error instanceof BodyBudgetExceeded)
      throw new ProviderError('invalid_response', 502)
    throw error
  }
}
