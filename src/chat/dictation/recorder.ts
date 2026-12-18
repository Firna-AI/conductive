import {
  DICTATION_AUDIO_BITS_PER_SECOND,
  TRANSCRIPTION_MAX_BYTES,
} from '../../shared/transcriptions'

/**
 * The audio formats of a recording, the first that the browser records:
 * WebM with Opus, as Chrome, Edge, and Firefox record it, else MP4 with
 * AAC, as Safari records it. The route takes both.
 */
const recordedTypes = [
  'audio/webm;codecs=opus',
  'audio/mp4;codecs=mp4a.40.2',
  'audio/mp4',
] as const

/**
 * How often the recorder gives the audio that it has so far, in
 * milliseconds, so the page can count the bytes of a recording that runs.
 */
const PART_MS = 1_000

/** The audio of a recording that ended, with its content type. */
export interface Recording {
  readonly audio: Blob
  /** The content type of the audio, such as `audio/webm;codecs=opus`. */
  readonly type: string
}

/**
 * The end of a recording: its whole audio, or an overflow when the audio
 * passes the body limit of the route. The page drops no part of a
 * recording, because a recording plays only as a whole.
 */
export type Capture =
  { kind: 'complete'; recording: Recording } | { kind: 'overflow' }

/** A recording that runs. */
export interface LiveRecording {
  /** Ends the recording, and gives its capture. The microphone goes. */
  finish(): Promise<Capture>
  /** Ends the recording, and drops its audio. The microphone goes. */
  drop(): void
}

/** The microphone, which the page holds only while a recording runs. */
interface Microphone {
  /**
   * Starts a recording of the microphone. `ended` runs once when the
   * recording ends by itself: it nears the body limit of the route, or the
   * browser ended it, such as when the microphone went away. It fails when
   * the browser cannot record, and the microphone then goes.
   */
  record(ended: () => void): LiveRecording
  /** Lets the microphone go without a recording. */
  release(): void
}

/** The microphone and the recorder of the browser. */
export interface RecordingDevice {
  /** Asks for the microphone. It fails when the browser or macOS blocks it. */
  open(): Promise<Microphone>
}

/**
 * A recording of `recorder` in parts, so the page knows the size of the
 * recording as it grows. The recording ends by itself when one more part
 * could pass the body limit of the route, with room for the part that the
 * end gives. A browser can ignore the bit rate that the page asks for, and
 * it can give a large part late, so the page counts the bytes too. A
 * recording whose parts still pass the limit ends as an overflow, whole or
 * not at all. `release` lets the microphone go.
 */
function liveRecording(
  recorder: MediaRecorder,
  type: string,
  ended: () => void,
  release: () => void,
): LiveRecording {
  const parts: Blob[] = []
  let bytes = 0
  let largest = 0
  // Whether the recording has ended, or the page asked it to end.
  let done = false
  const end = () => {
    if (done) return
    done = true
    ended()
  }
  const capture = new Promise<Capture>((resolve) => {
    recorder.addEventListener('dataavailable', (event) => {
      parts.push(event.data)
      bytes += event.data.size
      largest = Math.max(largest, event.data.size)
      if (bytes + 2 * largest >= TRANSCRIPTION_MAX_BYTES) end()
    })
    recorder.addEventListener('stop', () => {
      release()
      resolve(
        bytes > TRANSCRIPTION_MAX_BYTES
          ? { kind: 'overflow' }
          : {
              kind: 'complete',
              recording: { audio: new Blob(parts, { type }), type },
            },
      )
      end()
    })
  })
  const stop = () => {
    done = true
    if (recorder.state !== 'inactive') recorder.stop()
  }
  recorder.start(PART_MS)
  return {
    finish: () => {
      stop()
      return capture
    },
    drop: () => {
      parts.length = 0
      stop()
      release()
    },
  }
}

/**
 * Records the microphone at the bit rate of dictation, in `type`. When the
 * browser cannot record, the microphone goes, and the call fails.
 */
function recordStream(
  stream: MediaStream,
  type: string,
  ended: () => void,
): LiveRecording {
  const release = () => stream.getTracks().forEach((track) => track.stop())
  try {
    const recorder = new MediaRecorder(stream, {
      mimeType: type,
      audioBitsPerSecond: DICTATION_AUDIO_BITS_PER_SECOND,
    })
    return liveRecording(recorder, type, ended, release)
  } catch (error) {
    release()
    throw error
  }
}

/** Whether a failure to open the microphone means that it is blocked. */
export function isBlocked(error: unknown): boolean {
  const name =
    typeof error === 'object' && error !== null && 'name' in error
      ? error.name
      : null
  return name === 'NotAllowedError' || name === 'SecurityError'
}

/**
 * The recording device of the browser, or null when the browser cannot
 * record audio in a format that the route takes: it has no
 * `MediaRecorder`, no `getUserMedia`, or neither format. It reads the
 * browser at each call.
 */
export function browserRecordingDevice(): RecordingDevice | null {
  const media = globalThis.navigator?.mediaDevices
  if (
    typeof globalThis.MediaRecorder !== 'function' ||
    typeof media?.getUserMedia !== 'function'
  ) {
    return null
  }
  const type = recordedTypes.find((each) => MediaRecorder.isTypeSupported(each))
  if (type === undefined) return null
  return {
    open: async () => {
      const stream = await media.getUserMedia({ audio: true })
      return {
        record: (ended) => recordStream(stream, type, ended),
        release: () => stream.getTracks().forEach((track) => track.stop()),
      }
    },
  }
}
