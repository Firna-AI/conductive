import { expect, it, vi } from 'vitest'

import { DESKTOP_ORIGIN } from '../../worker/security/desktop-contract.js'
import { installPermissions, type PermissionSession } from './permissions.js'

function permissions(platform: NodeJS.Platform = 'darwin') {
  const session = {
    setPermissionRequestHandler:
      vi.fn<PermissionSession['setPermissionRequestHandler']>(),
    setPermissionCheckHandler:
      vi.fn<PermissionSession['setPermissionCheckHandler']>(),
    setDevicePermissionHandler:
      vi.fn<PermissionSession['setDevicePermissionHandler']>(),
    setDisplayMediaRequestHandler:
      vi.fn<PermissionSession['setDisplayMediaRequestHandler']>(),
  }
  const microphone = { platform, ask: vi.fn(async () => true) }
  installPermissions(session, microphone)
  const request = session.setPermissionRequestHandler.mock.calls[0][0]
  const check = session.setPermissionCheckHandler.mock.calls[0][0]
  return { request, check, microphone }
}

it('checks audio only in the desktop main frame', () => {
  const { check, microphone } = permissions()
  expect(
    check(null, 'media', DESKTOP_ORIGIN, {
      isMainFrame: true,
      mediaType: 'audio',
    }),
  ).toBe(true)
  for (const [name, origin, details] of [
    ['video', DESKTOP_ORIGIN, { isMainFrame: true, mediaType: 'video' }],
    [
      'unknown media',
      DESKTOP_ORIGIN,
      { isMainFrame: true, mediaType: 'unknown' },
    ],
    ['missing media', DESKTOP_ORIGIN, { isMainFrame: true }],
    ['subframe', DESKTOP_ORIGIN, { isMainFrame: false, mediaType: 'audio' }],
    [
      'other origin',
      'https://untrusted.test',
      { isMainFrame: true, mediaType: 'audio' },
    ],
    ['invalid origin', 'invalid', { isMainFrame: true, mediaType: 'audio' }],
  ] as const) {
    expect(check(null, 'media', origin, details), name).toBe(false)
  }
  expect(microphone.ask).not.toHaveBeenCalled()
})

it('denies unsafe recording requests before asking macOS', () => {
  const { request, microphone } = permissions()
  for (const [name, details] of [
    [
      'video',
      {
        isMainFrame: true,
        requestingUrl: DESKTOP_ORIGIN,
        mediaTypes: ['video'],
      },
    ],
    [
      'audio and video',
      {
        isMainFrame: true,
        requestingUrl: DESKTOP_ORIGIN,
        mediaTypes: ['audio', 'video'],
      },
    ],
    ['missing media', { isMainFrame: true, requestingUrl: DESKTOP_ORIGIN }],
    [
      'empty media',
      { isMainFrame: true, requestingUrl: DESKTOP_ORIGIN, mediaTypes: [] },
    ],
    [
      'subframe',
      {
        isMainFrame: false,
        requestingUrl: DESKTOP_ORIGIN,
        mediaTypes: ['audio'],
      },
    ],
    [
      'other origin',
      {
        isMainFrame: true,
        requestingUrl: 'https://untrusted.test',
        mediaTypes: ['audio'],
      },
    ],
  ] satisfies [string, Parameters<typeof request>[3]][]) {
    const answer = vi.fn()
    request(null, 'media', answer, details)
    expect(answer, name).toHaveBeenCalledExactlyOnceWith(false)
  }
  expect(microphone.ask).not.toHaveBeenCalled()
})

it('keeps clipboard writes in the desktop main frame and denies other permissions', () => {
  const { request, check, microphone } = permissions()
  for (const [permission, main, origin, allowed] of [
    ['clipboard-sanitized-write', true, DESKTOP_ORIGIN, true],
    ['clipboard-sanitized-write', false, DESKTOP_ORIGIN, false],
    ['clipboard-sanitized-write', true, 'https://untrusted.test', false],
    ['clipboard-read', true, DESKTOP_ORIGIN, false],
    ['notifications', true, DESKTOP_ORIGIN, false],
    ['display-capture', true, DESKTOP_ORIGIN, false],
  ] as const) {
    const answer = vi.fn()
    request(null, permission, answer, {
      isMainFrame: main,
      requestingUrl: origin,
    })
    expect(answer, permission).toHaveBeenCalledExactlyOnceWith(allowed)
    expect(
      check(null, permission, origin, { isMainFrame: main }),
      permission,
    ).toBe(allowed)
  }
  expect(microphone.ask).not.toHaveBeenCalled()
})

it('allows the desktop main frame audio on Linux without asking macOS', () => {
  const { request, microphone } = permissions('linux')
  const answer = vi.fn()
  request(null, 'media', answer, {
    isMainFrame: true,
    requestingUrl: `${DESKTOP_ORIGIN}/chat`,
    mediaTypes: ['audio'],
  })
  expect(answer).toHaveBeenCalledExactlyOnceWith(true)
  expect(microphone.ask).not.toHaveBeenCalled()
})

it.each([true, false])(
  'waits for macOS and answers with its microphone result: %s',
  async (granted) => {
    const { request, microphone } = permissions()
    let complete: (allowed: boolean) => void = () => {
      throw new Error('The microphone prompt has not started')
    }
    const prompt = new Promise<boolean>((resolve) => {
      complete = resolve
    })
    microphone.ask.mockReturnValueOnce(prompt)
    const answer = vi.fn()
    request(null, 'media', answer, {
      isMainFrame: true,
      requestingUrl: DESKTOP_ORIGIN,
      mediaTypes: ['audio'],
    })

    expect(microphone.ask).toHaveBeenCalledExactlyOnceWith()
    expect(answer).not.toHaveBeenCalled()
    complete(granted)
    await prompt
    expect(answer).toHaveBeenCalledExactlyOnceWith(granted)
  },
)

it('denies audio when the macOS prompt fails', async () => {
  const { request, microphone } = permissions()
  const prompt = Promise.reject(new Error('The microphone prompt failed'))
  microphone.ask.mockReturnValueOnce(prompt)
  const answer = vi.fn()
  request(null, 'media', answer, {
    isMainFrame: true,
    requestingUrl: DESKTOP_ORIGIN,
    mediaTypes: ['audio'],
  })
  await prompt.catch(() => {})
  expect(answer).toHaveBeenCalledExactlyOnceWith(false)
})
