import type { FetchLike } from '../../app/api/client'
import { ParseError, record, text } from '../../app/api/parse'
import { transcriptionsPath } from '../../shared/transcriptions'
import type { Recording } from './recorder'

/**
 * The end of one try to turn a recording into text, as the composer shows
 * it:
 * - `text`: the text of the recording, which goes into the draft.
 * - `no-speech`: the model wrote no text.
 * - `busy`: the route refused the recording while another transcription
 *   of the member ran. The tab keeps the recording for Try again.
 * - `failed`: the model, the route, or the connection failed. The tab keeps
 *   the recording for Try again.
 * - `refused`: the route refused the recording itself, for its size or its
 *   type. The same recording would fail again, so the tab drops it.
 */
export type Transcription =
  | { kind: 'text'; text: string }
  | { kind: 'no-speech' }
  | { kind: 'busy' }
  | { kind: 'failed' }
  | { kind: 'refused' }

/** The error code of a refusal while another transcription of the member runs. */
const inProgressCode = 'transcription_in_progress'

/** The JSON body of an answer, or null when it has none. */
async function bodyOf(response: Response): Promise<unknown> {
  try {
    const body: unknown = await response.json()
    return body
  } catch {
    return null
  }
}

/** The error code of a refusal, or null when its body names none. */
function codeOf(body: unknown): string | null {
  try {
    return text(record(record(body).error, 'error'), 'code')
  } catch (error) {
    if (error instanceof ParseError) return null
    throw error
  }
}

/** The text of an answer, as `TranscriptionResponse` gives it, or null. */
function textOf(body: unknown): string | null {
  try {
    return text(record(body), 'text')
  } catch (error) {
    if (error instanceof ParseError) return null
    throw error
  }
}

/**
 * Sends a recording to the route of the org `orgId`, which turns it into
 * text, as [Dictation: the route](../../../docs/protocol/dictation-route.md)
 * says. The body is the raw audio, with its audio content type. `fetch` is
 * the fetch of the API client of the org, so the web app and the Mac app
 * keep their transport, and a refusal of a suspended org reaches the app.
 * It never fails: each failure is an outcome, as `Transcription` says.
 */
export async function requestTranscription(
  fetch: FetchLike,
  orgId: string,
  recording: Recording,
): Promise<Transcription> {
  let response: Response
  try {
    response = await fetch(transcriptionsPath(orgId), {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': recording.type },
      body: recording.audio,
    })
  } catch {
    return { kind: 'failed' }
  }
  if (response.status === 413 || response.status === 415) {
    return { kind: 'refused' }
  }
  const body = await bodyOf(response)
  if (!response.ok) {
    return codeOf(body) === inProgressCode
      ? { kind: 'busy' }
      : { kind: 'failed' }
  }
  const words = textOf(body)
  if (words === null) return { kind: 'failed' }
  return words.trim() === ''
    ? { kind: 'no-speech' }
    : { kind: 'text', text: words }
}
