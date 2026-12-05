import { TOOL_TURN_HEADER } from '../../src/shared/agent-tools'
import { requireCallingToolTurn } from './calling-turn'
import { readImageInput } from './image-input'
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
  const { turn } = await authorize()
  const input = await readImageInput(request)
  const reply = await services.generateImage({
    turn,
    input,
    signal: request.signal,
    confirmTurn: async () => {
      await authorize()
    },
  })
  return Response.json(reply)
}
