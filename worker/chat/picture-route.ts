import {
  readChatPictureKey,
  type ChatPictureResponse,
} from '../../src/shared/chat-pictures'
import type { AppEnv } from '../env'
import { HttpError } from '../http'
import { base64 } from '../sandbox/machine/file-content'
import { gate } from '../security/gate'
import { readChatPicture } from './picture-store'
import { findChatWorkspace } from './queries'

const PICTURES_PATH = /^\/api\/orgs\/[^/]+\/workspaces\/([^/]+)\/chat-pictures$/

function workspaceNotFound(): HttpError {
  return new HttpError(
    404,
    'workspace_not_found',
    'The workspace is not available.',
  )
}

/**
 * Serves `GET` of `chatPicturePath`, with the access rule of a chat read:
 * the gate, and a workspace of the org in an org that is not deleted. So an
 * archived workspace and a suspended org keep their pictures. A query that
 * names no stored picture of that workspace gets `404 not_found`, also when
 * another workspace holds the picture. The reply is JSON, so the browser
 * never opens the bytes, such as of an SVG file, as a page of the app.
 */
export async function chatPictureRoute(
  request: Request,
  env: AppEnv,
  now: () => number,
): Promise<Response | null> {
  const url = new URL(request.url)
  const match = url.pathname.match(PICTURES_PATH)
  if (!match || request.method !== 'GET' || request.headers.has('Upgrade'))
    return null
  const context = await gate(request, env, now())
  let workspaceId: string
  try {
    workspaceId = decodeURIComponent(match[1])
  } catch {
    throw workspaceNotFound()
  }
  const orgId = context.org?.id
  if (!orgId || !(await findChatWorkspace(env.DB, orgId, workspaceId)))
    throw workspaceNotFound()
  const key = readChatPictureKey(url.searchParams)
  const picture =
    key && (await readChatPicture(env, orgId, workspaceId, key, now()))
  if (!picture)
    throw new HttpError(404, 'not_found', 'The picture is not available.')
  return Response.json({
    mediaType: picture.mediaType,
    sizeBytes: picture.bytes.byteLength,
    content: base64(picture.bytes),
  } satisfies ChatPictureResponse)
}
