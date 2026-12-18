import { afterEach, expect, it, vi } from 'vitest'

import {
  requestTranscription,
  type TranscriptionModelCall,
} from './transcription-model'

afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
})

it('encodes the recording and requests transcription without a language or retained model output', async () => {
  vi.useFakeTimers({ now: 0 })
  const run = vi.fn<TranscriptionModelCall>().mockResolvedValue({
    text: 'A private message.',
    segments: [{ text: 'Discard this metadata.' }],
  })
  expect(
    await requestTranscription(
      'operator-model',
      run,
      Uint8Array.from([0, 1, 255]).buffer,
    ),
  ).toBe('A private message.')
  expect(run).toHaveBeenCalledExactlyOnceWith(
    'operator-model',
    { audio: 'AAH/', task: 'transcribe' },
    { signal: expect.any(AbortSignal) },
  )
  expect(vi.getTimerCount()).toBe(0)
})

it.each([
  { name: 'no speech', result: { text: '' }, text: '' },
  { name: 'only whitespace', result: { text: ' \n ' }, text: '' },
])('returns empty text for $name', async ({ result, text }) => {
  const run = vi.fn<TranscriptionModelCall>().mockResolvedValue(result)
  expect(
    await requestTranscription('operator-model', run, new ArrayBuffer(0)),
  ).toBe(text)
})

it.each([
  {
    name: 'a failed call',
    run: async () => {
      throw new Error('private speech in the error')
    },
  },
  { name: 'an invalid answer', run: async () => ({ text: 12 }) },
  { name: 'a missing answer', run: async () => undefined },
])(
  'warns with safe fields and refuses $name without a retry',
  async ({ run: implementation }) => {
    const warning = vi
      .spyOn(console, 'warn')
      .mockImplementation(() => undefined)
    const run = vi.fn<TranscriptionModelCall>(implementation)
    await expect(
      requestTranscription('operator-model', run, new ArrayBuffer(0)),
    ).rejects.toMatchObject({ status: 502, code: 'transcription_failed' })
    expect(run).toHaveBeenCalledTimes(1)
    expect(warning).toHaveBeenCalledExactlyOnceWith({
      kind: 'transcription_request_failed',
      message: 'The transcription request failed.',
      error: { kind: 'error' },
    })
  },
)

it('aborts a late model at sixty seconds without a retry and ignores its late answer', async () => {
  vi.useFakeTimers({ now: 0 })
  const warning = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
  let finish: (value: unknown) => void = () => {}
  const run = vi.fn<TranscriptionModelCall>(
    () =>
      new Promise((resolve) => {
        finish = resolve
      }),
  )
  const request = requestTranscription(
    'operator-model',
    run,
    new ArrayBuffer(0),
  )
  const outcome = expect(request).rejects.toMatchObject({
    status: 502,
    code: 'transcription_failed',
  })
  await vi.advanceTimersByTimeAsync(59_999)
  expect(run).toHaveBeenCalledTimes(1)
  expect(run.mock.calls[0][2].signal.aborted).toBe(false)
  await vi.advanceTimersByTimeAsync(1)
  await outcome
  expect(run.mock.calls[0][2].signal.aborted).toBe(true)
  finish({ text: 'A late private answer.' })
  expect(run).toHaveBeenCalledTimes(1)
  expect(warning).toHaveBeenCalledExactlyOnceWith({
    kind: 'transcription_request_failed',
    message: 'The transcription request failed.',
    error: { kind: 'error' },
  })
  expect(vi.getTimerCount()).toBe(0)
})
