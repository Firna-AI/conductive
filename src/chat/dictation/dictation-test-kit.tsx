import { act, type ReactElement } from 'react'
import { onTestFinished, vi } from 'vitest'
import type { Delay } from '../../app/events'
import { transcriptionsPath } from '../../shared/transcriptions'
import type { FakeApiServer } from '../../test-support/fake-api'
import { FAKE_IDS, FAKE_TIME } from '../../test-support/fixtures/core'
import { Dictation } from './dictation'
import { browserRecordingDevice } from './recorder'
import { DictationContext } from './use-dictation'

// The microphone and the recorder of a browser, a clock that the test
// moves, and the route that turns a recording into text, which answers when
// the test says, for the tests of Dictate in the composers. happy-dom has
// no microphone and no recorder.

/** A recording that reached the route, which waits for its answer. */
interface HeldTranscription {
  /** The content type of the request. */
  type: string | null
  /** The audio of the request, as text, and its size in bytes. */
  audio: string
  bytes: number
  /** Gives the answer of the route. */
  answer: (response: Response) => Promise<void>
}

/** The answer of the route with the text of a recording. */
export const textAnswer = (text: string) => Response.json({ text })

/** A refusal of the route with its status and its error code. */
export const refusal = (status: number, code: string) =>
  Response.json({ error: { code, message: 'Refused.' } }, { status })

/** The audio of the part that the fake recorder gives at Stop. */
export const spokenAudio = 'speech'

/**
 * Installs a fake microphone and recorder in the page until the test ends,
 * and serves the route of dictation on `server`. `types` are the formats
 * that the recorder can record, WebM with Opus by default. With
 * `recorder: false`, the page has a microphone but no `MediaRecorder`.
 * `wrap` puts a composer inside a dictation of the tab with the clock of
 * the test, which `advance` moves.
 */
export function fakeDictation(options: {
  server: FakeApiServer
  types?: readonly string[]
  recorder?: false
}) {
  const types = options.types ?? ['audio/webm;codecs=opus']
  const recorders: FakeRecorder[] = []
  const tracks: { stopped: boolean }[] = []
  // What goes wrong at the next press: the microphone is blocked, the
  // recorder cannot start, or the browser asks until the test answers.
  const faults: {
    block: unknown
    recorder: boolean
    question: Promise<void> | null
  } = { block: null, recorder: false, question: null }
  class FakeRecorder extends EventTarget {
    static isTypeSupported(type: string) {
      return types.includes(type)
    }
    state: RecordingState = 'inactive'
    /** The part that the recorder gives at the end of the recording. */
    last = new Blob([spokenAudio])
    readonly options: MediaRecorderOptions | undefined
    constructor(_stream: unknown, recorderOptions?: MediaRecorderOptions) {
      super()
      if (faults.recorder) {
        throw new DOMException(
          'The recorder could not start.',
          'NotSupportedError',
        )
      }
      this.options = recorderOptions
      recorders.push(this)
    }
    start() {
      this.state = 'recording'
    }
    stop() {
      this.state = 'inactive'
      // The last part, then the end, after the call, as a browser does.
      queueMicrotask(() => {
        this.give(this.last)
        this.dispatchEvent(new Event('stop'))
      })
    }
    /** A part of the recording, as the browser gives it each second. */
    give(data: Blob) {
      // The `BlobEvent` of happy-dom drops its data.
      const event = new Event('dataavailable')
      Object.defineProperty(event, 'data', { value: data })
      this.dispatchEvent(event)
    }
  }
  vi.stubGlobal(
    'MediaRecorder',
    options.recorder === false ? undefined : FakeRecorder,
  )
  Object.defineProperty(navigator, 'mediaDevices', {
    configurable: true,
    value: {
      getUserMedia: async () => {
        if (faults.question !== null) await faults.question
        if (faults.block !== null) throw faults.block
        const track = { stopped: false, stop: () => (track.stopped = true) }
        tracks.push(track)
        return { getTracks: () => [track] }
      },
    },
  })
  onTestFinished(() => {
    Reflect.deleteProperty(navigator, 'mediaDevices')
    vi.unstubAllGlobals()
  })
  let now = FAKE_TIME
  const timers = new Set<{ at: number; run: () => unknown }>()
  const delay: Delay = (ms, run) => {
    const timer = { at: now + ms, run }
    timers.add(timer)
    return () => timers.delete(timer)
  }
  const dictation = new Dictation({
    now: () => now,
    delay,
    device: browserRecordingDevice,
  })
  const requests: HeldTranscription[] = []
  options.server.handle(
    'POST',
    transcriptionsPath(FAKE_IDS.org),
    async (request) => {
      const audio = await request.arrayBuffer()
      return new Promise<Response>((resolve) =>
        requests.push({
          type: request.headers.get('Content-Type'),
          audio: new TextDecoder().decode(audio),
          bytes: audio.byteLength,
          answer: (response) => act(async () => resolve(response)),
        }),
      )
    },
  )
  return {
    requests,
    recorders,
    /**
     * The next press of Dictate meets a microphone that `error` keeps from
     * the page, such as a block or a missing device. Null ends the fault.
     */
    block: (error: unknown) => {
      faults.block = error
    },
    /** Whether the recorder of the browser fails to start. */
    failRecorder: (fails: boolean) => {
      faults.recorder = fails
    },
    /**
     * The browser asks the member for the microphone at the next press, and
     * waits until the test runs the result, which allows it.
     */
    holdMicrophone: () => {
      let allow = () => {}
      faults.question = new Promise((resolve) => {
        allow = resolve
      })
      return () =>
        act(async () => {
          faults.question = null
          allow()
        })
    },
    /** Whether the page holds no microphone. */
    released: () => tracks.every((track) => track.stopped),
    /** Moves the clock on, and runs each timer that comes due, in order. */
    advance: async (ms: number) => {
      const end = now + ms
      for (;;) {
        const [due] = [...timers]
          .filter((timer) => timer.at <= end)
          .sort((a, b) => a.at - b.at)
        if (due === undefined) break
        timers.delete(due)
        now = due.at
        await act(async () => due.run())
      }
      now = end
    },
    wrap: (composer: ReactElement) => (
      <DictationContext.Provider value={dictation}>
        {composer}
      </DictationContext.Provider>
    ),
  }
}
