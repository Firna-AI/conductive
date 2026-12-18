import type { AppEnv } from '../env'
import { HttpError, isRecord } from '../http'
import { errorSummary } from '../warning-values'
import { warnWorker } from '../warnings'

export type TranscriptionModelCall = (
  model: string,
  input: { audio: string; task: 'transcribe' },
  options: { signal: AbortSignal },
) => Promise<unknown>

export function transcriptionModelBinding(
  env: AppEnv,
): TranscriptionModelCall | undefined {
  const ai = env.AI
  return ai
    ? (model, input, options) => ai.run(model, input, options)
    : undefined
}

export async function requestTranscription(
  model: string,
  run: TranscriptionModelCall,
  audio: ArrayBuffer,
): Promise<string> {
  const controller = new AbortController()
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    const deadline = new Promise<never>((_resolve, reject) => {
      timer = setTimeout(() => {
        controller.abort()
        reject(new Error('The transcription request timed out.'))
      }, 60_000)
    })
    const result = await Promise.race([
      run(
        model,
        { audio: encodedAudio(audio), task: 'transcribe' },
        { signal: controller.signal },
      ),
      deadline,
    ])
    if (!isRecord(result) || typeof result.text !== 'string')
      throw new Error('The transcription answer is not valid.')
    return result.text.trim()
  } catch (error) {
    warnWorker({
      kind: 'transcription_request_failed',
      error: errorSummary(error),
    })
    throw new HttpError(
      502,
      'transcription_failed',
      'The recording was not turned into text. Try again.',
    )
  } finally {
    clearTimeout(timer)
  }
}

function encodedAudio(audio: ArrayBuffer): string {
  const bytes = new Uint8Array(audio)
  const parts: string[] = []
  for (let offset = 0; offset < bytes.length; offset += 16_384)
    parts.push(String.fromCharCode(...bytes.subarray(offset, offset + 16_384)))
  return btoa(parts.join(''))
}
