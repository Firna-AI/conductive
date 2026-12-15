import type { AppEnv } from '../env'
import { defaultLogin, readDefaultLoginAccess } from './default-login'
import { sessionLoginCandidate } from './login-access-data'

export async function resolveImageLogin(
  env: AppEnv,
  workspaceId: string,
  senderId: string,
) {
  const access = await readDefaultLoginAccess(
    env,
    { workspaceId },
    senderId,
    'codex',
  )
  const login = defaultLogin(access)
  if (!access || !login) return null
  const kind = sessionLoginCandidate(access, login)?.kind
  return kind === 'api-key' || kind === 'token' ? { login, kind } : null
}
