import { ProviderError } from '../errors'
import type { InstaboxContext } from './context'
import { InstaboxFiles } from './files'
import { getMachine } from './operations'
import { InstaboxGuest } from './process'

export interface GuestSession {
  readonly machine: string
  readonly files: InstaboxFiles
  readonly guest: InstaboxGuest
}

/**
 * Starts a group of guest calls with one read of the machine. A command or
 * a file read would wake a machine that paused itself, so a machine that
 * does not run is a conflict and gets no guest call.
 */
export async function guestSession(
  context: InstaboxContext,
  id: string,
): Promise<GuestSession> {
  const machine = await getMachine(context, id)
  if (machine.state !== 'running' || !machine.ready)
    throw new ProviderError('conflict', 409)
  return {
    machine: id,
    files: new InstaboxFiles(context, id),
    guest: new InstaboxGuest(context, id),
  }
}
