/**
 * The catalogue paths of the stored pictures of chat pictures that screens
 * link to: the chats that show stored pictures while the cloud computer
 * does not run, and the stored picture that a press on a picture or on the
 * chip of an attached image opens over each of them.
 */
export const storedPicturePaths = {
  /** The answer with its picture while the cloud computer is stopped. */
  answerStopped: 'app/file-mentions/answers/stopped',
  /** The answer with its picture in an archived workspace. */
  answerArchived: 'app/file-mentions/answers/archived',
  /** The stored picture of the agent picture over the stopped workspace. */
  answerCopy: 'app/file-mentions/answers/stored-copy',
  /** The stored picture of the agent picture over the archived workspace. */
  answerCopyArchived: 'app/file-mentions/answers/stored-copy/archived',
  /** The sent message with its files while the cloud computer is stopped. */
  sentStopped: 'app/attachments/sent/stopped',
  /** The stored picture of the attached screenshot over the stopped workspace. */
  attachmentCopy: 'app/attachments/stored-copy',
} as const
