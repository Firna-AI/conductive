import { imageError } from './image-errors'

const IMAGE_DEADLINE_MS = 480_000

/** Owns the signal and the deadline for routing, upload, and reply reads. */
export class ImageCallLifetime {
  private readonly controller = new AbortController()
  private readonly caller: AbortSignal
  readonly signal = this.controller.signal

  constructor(caller: AbortSignal) {
    this.caller = caller
  }

  abort(reason: unknown): void {
    this.controller.abort(reason)
  }

  async run<T>(work: () => Promise<T>): Promise<T> {
    if (this.caller.aborted) throw imageError('image_upstream_unavailable')
    const abort = () =>
      this.controller.abort(imageError('image_upstream_unavailable'))
    const ended = new Promise<never>((_resolve, reject) => {
      this.signal.addEventListener('abort', () => reject(this.signal.reason), {
        once: true,
      })
    })
    const timer = setTimeout(abort, IMAGE_DEADLINE_MS)
    this.caller.addEventListener('abort', abort, { once: true })
    try {
      return await Promise.race([ended, work()])
    } finally {
      clearTimeout(timer)
      this.caller.removeEventListener('abort', abort)
    }
  }
}
