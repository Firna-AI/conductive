import type { AttachmentUploadTarget } from '../../src/shared/messages'
import type { AppEnv } from '../env'
import { uploadAttachment } from '../test-support/attachment-upload'
import { TEST_TIME, type TestHarness } from '../test-support/harness'
import { attachmentBucket } from './attachment-record'
import { WORKSPACE_ID } from './harness.test-support'
import { CHAT_PICTURE_PREFIX, readChatPicture } from './picture-store'

/** The first eight bytes of a PNG file. */
export const SHOT_BYTES = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
])

interface Owner {
  org: { id: string }
  owner: { id: string }
}

/**
 * Uploads files of the owner with their names, to the workspace of the chat
 * fixture or to another target. A PNG name gives an image.
 */
export function namedUploads(harness: TestHarness, fixture: Owner) {
  let sequence = 0
  return (
    name: string,
    bytes: Uint8Array,
    target: AttachmentUploadTarget = {
      type: 'workspace',
      workspaceId: WORKSPACE_ID,
    },
  ) =>
    uploadAttachment(
      harness.env,
      {
        orgId: fixture.org.id,
        uploaderUserId: fixture.owner.id,
        target,
        name,
        ...(name.endsWith('.png')
          ? { kind: 'image', mediaType: 'image/png' }
          : { kind: 'file', mediaType: 'application/octet-stream' }),
      },
      bytes,
      { now: () => TEST_TIME, newId: () => `named-file-${++sequence}` },
    )
}

/** The stored picture of an attached file in the chat fixture workspace. */
export function attachedPicture(
  harness: TestHarness,
  fixture: Owner,
  fileId: string,
) {
  return readChatPicture(
    harness.env,
    fixture.org.id,
    WORKSPACE_ID,
    { kind: 'attachment', fileId },
    TEST_TIME,
  )
}

/** The object keys of every stored picture in the bucket. */
export async function pictureObjects(harness: TestHarness): Promise<string[]> {
  const listed = await attachmentBucket(harness.env).list({
    prefix: CHAT_PICTURE_PREFIX,
  })
  return listed.objects.map((object) => object.key)
}

/** One call to the bucket. A stored picture has the key `picture`. */
export type ObjectStep =
  | { step: 'get'; key: string; options?: R2GetOptions }
  | { step: 'put' | 'put done' | 'delete'; key: string }

/**
 * Records each read, write, and delete of an object, in the order of the
 * calls. A write records its start and its end.
 */
export function recordedObjects(env: AppEnv, steps: ObjectStep[]): AppEnv {
  const bucket = attachmentBucket(env)
  const name = (key: string) =>
    key.startsWith(CHAT_PICTURE_PREFIX) ? 'picture' : key
  return {
    ...env,
    CHAT_ATTACHMENTS: new Proxy(bucket, {
      get(target, property) {
        if (property === 'get')
          return (key: string, options?: R2GetOptions) => {
            steps.push({ step: 'get', key: name(key), options })
            return target.get(key, options)
          }
        if (property === 'put')
          return async (...args: Parameters<R2Bucket['put']>) => {
            steps.push({ step: 'put', key: name(args[0]) })
            const stored = await target.put(...args)
            steps.push({ step: 'put done', key: name(args[0]) })
            return stored
          }
        if (property === 'delete')
          return (keys: string | string[]) => {
            for (const key of [keys].flat())
              steps.push({ step: 'delete', key: name(key) })
            return target.delete(keys)
          }
        return Reflect.get(target, property, target)
      },
    }),
  }
}
