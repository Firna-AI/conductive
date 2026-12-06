import { TOOL_TURN_HEADER } from '../../src/shared/agent-tools'
import {
  requireCallingToolTurn,
  requireCallingToolTurnAfterAccess,
} from './calling-turn'
import { readImageInput } from './image-input'
import { ImageCallLifetime } from './image-lifetime'
import type { AgentToolServices } from './services'
import type { CallingWorkspace } from './store'

export async function generateImageFromTool(
  request: Request,
  db: D1Database,
  caller: CallingWorkspace,
  services: AgentToolServices,
): Promise<Response> {
  const turnId = request.headers.get(TOOL_TURN_HEADER)
  const authorize = () => requireCallingToolTurn(db, caller, turnId, services)
  const lifetime = new ImageCallLifetime(request.signal)
  return lifetime.run(async () => {
    const { turn } = await authorize()
    const { signal } = lifetime
    signal.throwIfAborted()
    const body = request.body?.pipeThrough(new TransformStream(), { signal })
    const init = { body, signal, duplex: 'half' as const }
    const input = await readImageInput(new Request(request, init), (reason) =>
      lifetime.abort(reason),
    )
    signal.throwIfAborted()
    const reply = await services.generateImage({
      turn,
      input,
      signal,
      confirmTurn: () =>
        requireCallingToolTurnAfterAccess(
          db,
          caller,
          turnId,
          turn.senderUserId,
          services,
        ).then(() => undefined),
    })
    return Response.json(reply)
  })
}
