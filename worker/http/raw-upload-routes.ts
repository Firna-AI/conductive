import { ATTACHMENT_PART_BYTES } from '../../src/shared/messages'
import {
  TRANSCRIPTION_CONTENT_TYPES,
  TRANSCRIPTION_MAX_BYTES,
} from '../../src/shared/transcriptions'
import { HttpError } from '../http'
import { attachmentTooLarge } from '../chat/attachment-record'

const RAW_UPLOAD_ROUTES = [
  {
    method: 'PUT',
    kind: 'part',
    pattern:
      /^\/api\/orgs\/[^/]+\/attachments\/uploads\/(?<uploadId>[^/]+)\/parts\/(?<partNumber>[^/]+)$/,
    maxBytes: ATTACHMENT_PART_BYTES,
    contentTypes: ['application/octet-stream'],
    tooLarge: attachmentTooLarge,
  },
  {
    method: 'PUT',
    kind: 'part',
    pattern:
      /^\/api\/orgs\/[^/]+\/workspaces\/(?<workspaceId>[^/]+)\/attachments\/uploads\/(?<uploadId>[^/]+)\/parts\/(?<partNumber>[^/]+)$/,
    maxBytes: ATTACHMENT_PART_BYTES,
    contentTypes: ['application/octet-stream'],
    tooLarge: attachmentTooLarge,
  },
  {
    method: 'POST',
    kind: 'transcription',
    pattern: /^\/api\/orgs\/[^/]+\/transcriptions$/,
    maxBytes: TRANSCRIPTION_MAX_BYTES,
    contentTypes: TRANSCRIPTION_CONTENT_TYPES,
    tooLarge: recordingTooLarge,
  },
] as const

interface RawUploadPolicy {
  maxBytes: number
  contentTypes: readonly string[]
  tooLarge: () => HttpError
}

export type RawUploadRoute = RawUploadPolicy &
  (
    | {
        kind: 'part'
        workspaceIdSegment: string | null
        uploadIdSegment: string
        partNumberSegment: string
      }
    | { kind: 'transcription' }
  )

/** The gate, entry budget, and feature dispatch use this same exact registry. */
export function rawUploadRoute(
  request: Pick<Request, 'url' | 'method'>,
): RawUploadRoute | null {
  const path = new URL(request.url).pathname
  for (const route of RAW_UPLOAD_ROUTES) {
    const match =
      request.method === route.method ? path.match(route.pattern) : null
    if (!match) continue
    const base = {
      maxBytes: route.maxBytes,
      contentTypes: route.contentTypes,
      tooLarge: route.tooLarge,
    }
    if (route.kind === 'transcription')
      return { ...base, kind: 'transcription' }
    if (match.groups?.uploadId && match.groups.partNumber)
      return {
        ...base,
        kind: 'part',
        workspaceIdSegment: match.groups?.workspaceId ?? null,
        uploadIdSegment: match.groups.uploadId,
        partNumberSegment: match.groups.partNumber,
      }
  }
  return null
}

export function rawUploadHeaders(
  request: Request,
  route: RawUploadRoute,
): number | undefined {
  const value = request.headers.get('Content-Type')?.trim().toLowerCase()
  const type = route.kind === 'part' ? value : value?.split(';')[0].trim()
  if (!type || !route.contentTypes.includes(type))
    throw route.kind === 'part'
      ? new HttpError(
          415,
          'file_content_type_required',
          'Send the file as application/octet-stream.',
        )
      : new HttpError(
          415,
          'recording_type_unsupported',
          'The recording format is not supported. Record a new message.',
        )
  return route.kind === 'part'
    ? rawUploadLength(request, route.maxBytes)
    : undefined
}

function recordingTooLarge(): HttpError {
  return new HttpError(
    413,
    'recording_too_large',
    'The recording is too large. Record a shorter message.',
  )
}

function rawUploadLength(request: Request, maxBytes: number): number {
  const declared = request.headers.get('Content-Length')
  if (declared === null)
    throw new HttpError(
      411,
      'content_length_required',
      'Send the file with its byte length.',
    )
  const length = Number(declared)
  if (!/^[0-9]+$/.test(declared))
    throw new HttpError(
      400,
      'invalid_content_length',
      'The file byte length is not valid.',
    )
  if (length > maxBytes) throw attachmentTooLarge()
  if (!Number.isSafeInteger(length))
    throw new HttpError(
      400,
      'invalid_content_length',
      'The file byte length is not valid.',
    )
  return length
}
