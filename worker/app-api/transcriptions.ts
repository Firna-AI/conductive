import type { TranscriptionResponse } from '../../src/shared/transcriptions'
import {
  requestTranscription,
  transcriptionModelBinding,
} from '../chat/transcription-model'
import type { AppDependencies, AppEnv } from '../env'
import { HttpError } from '../http'
import { rawUploadRoute } from '../http/raw-upload-routes'
import type { RequestContext } from '../security/gate'
import {
  claimTranscriptionLease,
  releaseTranscriptionLease,
} from './transcription-lease-data'

export async function transcriptionsRoute(
  request: Request,
  env: AppEnv,
  context: RequestContext,
  dependencies: AppDependencies,
): Promise<Response | null> {
  if (rawUploadRoute(request)?.kind !== 'transcription') return null
  const model = env.CONDUCTIVE_TRANSCRIPTION_MODEL?.trim()
  const run = dependencies.transcriptionModel ?? transcriptionModelBinding(env)
  if (!model || !run)
    throw new HttpError(
      503,
      'transcription_unavailable',
      'Dictation is not available. Try again later.',
    )
  const userId = context.user.id
  const token = dependencies.randomToken()
  if (
    !(await claimTranscriptionLease(env.DB, userId, token, dependencies.now()))
  )
    throw new HttpError(
      429,
      'transcription_in_progress',
      'Another dictation is still being turned into text. Try again later.',
    )
  try {
    const audio = await request.arrayBuffer()
    const text = await requestTranscription(model, run, audio)
    return Response.json({ text } satisfies TranscriptionResponse)
  } finally {
    await releaseTranscriptionLease(env.DB, userId, token)
  }
}
