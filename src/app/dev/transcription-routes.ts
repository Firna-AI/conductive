import {
  transcriptionsPath,
  type TranscriptionResponse,
} from '../../shared/transcriptions'
import type { DevBackend } from './backend'
import type { DevOptions } from './options'
import { ID, json, RouteError, type Route } from './router'

export function transcriptionRoutes(
  backend: DevBackend,
  options: DevOptions,
): Route[] {
  let failed = false
  return [
    {
      method: 'POST',
      path: transcriptionsPath(ID.org),
      answer: () => {
        if (!backend.state.waitlist.appAccess)
          throw new RouteError(
            403,
            'access_required',
            'Your account is on the waitlist. Use an invite code to get access.',
          )
        if (options.transcriptionFails && !failed) {
          failed = true
          throw new RouteError(
            502,
            'transcription_failed',
            'The recording was not turned into text. Try again.',
          )
        }
        return json({
          text: 'Please add a search field to the workspace list.',
        } satisfies TranscriptionResponse)
      },
    },
  ]
}
