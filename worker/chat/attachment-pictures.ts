import type { Attachment } from '../../src/shared/generated/Attachment'
import { FILE_READ_MAX_BYTES } from '../../src/shared/files'
import { pictureType } from '../../src/files/page/file-view'
import type { AppDependencies, AppEnv } from '../env'
import { randomToken } from '../security/crypto'
import { warnWorker } from '../warnings'
import { readAttachment } from './attachment-data'
import { attachmentBucket, type AttachmentRecord } from './attachment-record'
import { hasChatPicture } from './picture-data'
import { storeChatPicture } from './picture-store'

/**
 * Whether an attached file gets a stored picture: a PNG, JPEG, GIF, WebP, or
 * SVG file by the extension of its name, up to the read limit.
 */
function storablePicture(file: { name: string; sizeBytes: number }): boolean {
  return (
    pictureType(file.name) !== undefined &&
    file.sizeBytes <= FILE_READ_MAX_BYTES
  )
}

/**
 * Copies the upload of an attached picture file to the stored picture of
 * the file, in the workspace whose accepted message claims it. A file whose
 * picture has a row needs no read. The store adds that row only after its
 * caller has read the bytes, so the upload can go once the row exists. This
 * never throws: a failed copy stores nothing, and the caller goes on.
 */
export async function copyAttachmentPicture(
  env: AppEnv,
  workspaceId: string,
  record: AttachmentRecord,
  dependencies: Pick<AppDependencies, 'now' | 'randomToken'>,
): Promise<void> {
  if (
    record.state !== 'claimed' ||
    record.claimedWorkspaceId !== workspaceId ||
    record.bytesDeletedAt !== null ||
    !storablePicture(record)
  )
    return
  const key = { kind: 'attachment', fileId: record.id } as const
  try {
    if (await hasChatPicture(env.DB, workspaceId, key)) return
    const upload = await attachmentBucket(env).get(
      record.objectKey,
      boundedRead(record.sizeBytes),
    )
    // The cleanup that deleted the upload tried this copy first, or a purge
    // removed the file.
    if (!upload) return
    await storeChatPicture(
      env,
      {
        orgId: record.orgId,
        workspaceId,
        key,
        name: record.name,
        bytes: new Uint8Array(await upload.arrayBuffer()),
      },
      dependencies,
    )
  } catch {
    warnWorker({ kind: 'attachment_picture_copy_failed' })
  }
}

/**
 * Reads at most one byte above the read limit, so a larger object stores
 * nothing. R2 can refuse a range read of an empty object. An upload has the
 * size of its record, so an empty upload reads whole.
 */
function boundedRead(sizeBytes: number): R2GetOptions | undefined {
  return sizeBytes === 0
    ? undefined
    : { range: { offset: 0, length: FILE_READ_MAX_BYTES + 1 } }
}

/**
 * The copies of the attached picture files of accepted messages, in one
 * workspace object. They run one at a time, so they hold at most one
 * picture in memory.
 */
export class AttachmentPictureCopies {
  private last: Promise<void> = Promise.resolve()
  private readonly env: AppEnv
  private readonly now: () => number

  constructor(env: AppEnv, now: () => number) {
    this.env = env
    this.now = now
  }

  /**
   * Queues a copy for each picture file of an accepted message. The promise
   * settles when the queued copies end. It never rejects.
   */
  copy(workspaceId: string, files: readonly Attachment[]): Promise<void> {
    for (const file of files)
      if (storablePicture(file))
        this.last = this.last.then(() => this.copyFile(workspaceId, file.id))
    return this.last
  }

  private async copyFile(workspaceId: string, id: string): Promise<void> {
    try {
      const record = await readAttachment(this.env.DB, id)
      if (record)
        await copyAttachmentPicture(this.env, workspaceId, record, {
          now: this.now,
          randomToken,
        })
    } catch {
      warnWorker({ kind: 'attachment_picture_copy_failed' })
    }
  }
}
