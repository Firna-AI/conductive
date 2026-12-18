import { orgPath } from './api'

export const TRANSCRIPTION_MAX_BYTES = 5_000_000
export const DICTATION_MAX_DURATION_MS = 300_000
export const DICTATION_AUDIO_BITS_PER_SECOND = 64_000
export const TRANSCRIPTION_CONTENT_TYPES = ['audio/webm', 'audio/mp4'] as const

export interface TranscriptionResponse {
  text: string
}

export function transcriptionsPath(orgId: string): string {
  return `${orgPath(orgId)}/transcriptions`
}

export function transcriptionContentType(value: string | null): string | null {
  const type = value?.split(';')[0].trim().toLowerCase()
  return TRANSCRIPTION_CONTENT_TYPES.find((allowed) => allowed === type) ?? null
}
