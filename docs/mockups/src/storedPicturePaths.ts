/**
 * The kinds of chat picture that have a stored picture in the mockups: the
 * picture of an answer, and the chip of an attached image.
 */
export type StoredPictureKind = 'answer' | 'attachment'

/**
 * The states of the workspace over which the mockups draw a stored picture:
 * a stopped cloud computer, or an archived workspace, whose chat has no
 * files.
 */
export type StoredPictureState = 'stopped' | 'archived'

/**
 * The catalogue paths of a stored picture: the page of the stored picture,
 * which a press on its chat picture opens, and the chat under it, which
 * Close or the way back shows.
 */
interface StoredPicturePages {
  copy: string
  chat: string
}

/**
 * The catalogue paths of the stored pictures of chat pictures that screens
 * link to, for each kind of chat picture and each drawn state: the stored
 * picture that a press on a picture or on the chip of an attached image
 * opens, and the chat that shows the stored pictures while the cloud
 * computer does not run.
 */
export const storedPicturePaths = {
  answer: {
    stopped: {
      copy: 'app/file-mentions/answers/stored-copy',
      chat: 'app/file-mentions/answers/stopped',
    },
    archived: {
      copy: 'app/file-mentions/answers/stored-copy/archived',
      chat: 'app/file-mentions/answers/archived',
    },
  },
  attachment: {
    stopped: {
      copy: 'app/attachments/stored-copy',
      chat: 'app/attachments/sent/stopped',
    },
    archived: {
      copy: 'app/attachments/stored-copy/archived',
      chat: 'app/attachments/sent/archived',
    },
  },
} as const satisfies Record<
  StoredPictureKind,
  Record<StoredPictureState, StoredPicturePages>
>

/**
 * The drawn state of a chat that shows stored pictures: a chat with the
 * files of its workspace is over a stopped workspace, and a chat without
 * them is over an archived workspace.
 */
export function storedPictureState(files: boolean): StoredPictureState {
  return files ? 'stopped' : 'archived'
}
