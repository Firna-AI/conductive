import { AsyncLocalStorage } from 'node:async_hooks'

import { warnWorker } from '../warnings'

/** Only the test runtimes define it, so production warns and goes on. */
declare const __CONDUCTIVE_QUEUE_CHECK_FAILS__: boolean

/** The state of one queue turn, carried by the async context of its work. */
export interface QueueMark {
  holding: boolean
}

const marks = new AsyncLocalStorage<QueueMark>()

export function runMarked<T>(mark: QueueMark, work: () => Promise<T>) {
  return marks.run(mark, work)
}

/** An outside call and the work that it starts carry no mark. */
export function runUnmarked<T>(call: () => Promise<T>): Promise<T> {
  return marks.exit(call)
}

export class GitHubRequestInChatQueue extends Error {
  constructor() {
    super(
      'A GitHub request started while its caller held the chat queue. Send it through turn.outside.',
    )
    this.name = 'GitHubRequestInChatQueue'
  }
}

/** Reports a GitHub request whose caller holds the chat queue of a workspace. */
export function checkGitHubRequestOutsideQueue(): void {
  if (!marks.getStore()?.holding) return
  warnWorker({ kind: 'github_request_in_chat_queue' })
  if (
    typeof __CONDUCTIVE_QUEUE_CHECK_FAILS__ !== 'undefined' &&
    __CONDUCTIVE_QUEUE_CHECK_FAILS__
  )
    throw new GitHubRequestInChatQueue()
}
