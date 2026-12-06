import { EventEmitter } from 'node:events'
import { expect, it, vi } from 'vitest'

import { DESKTOP_ORIGIN } from '../../worker/security/desktop-contract.js'
import { installNavigation, navigationTarget } from './navigation.js'

it('admits native app actions only from the trusted main initiator', () => {
  const main = { url: `${DESKTOP_ORIGIN}/` }
  const child = { url: `${DESKTOP_ORIGIN}/` }
  let popup: (details: { url: string; referrer?: { url: string } }) => {
    action: 'deny'
  } = () => {
    throw new Error('Popup handler is not installed')
  }
  const contents = Object.assign(new EventEmitter(), {
    mainFrame: main,
    setWindowOpenHandler: (handler: typeof popup) => {
      popup = handler
    },
  })
  const dependencies = {
    load: vi.fn(async () => {}),
    external: vi.fn(async () => {}),
    signIn: vi.fn(async () => {}),
    preview: vi.fn(async () => {}),
    download: vi.fn(async () => {}),
    warn: vi.fn(),
  }
  installNavigation(contents, 'https://app.conductive.test', dependencies)
  for (const eventName of ['will-navigate', 'will-redirect']) {
    for (const initiator of [child, null, undefined]) {
      const event = {
        url: 'https://app.conductive.test/frame-takeover',
        frame: main,
        initiator,
        isMainFrame: true,
        preventDefault: vi.fn(),
      }
      contents.emit(eventName, event)
      expect(event.preventDefault, eventName).toHaveBeenCalledTimes(1)
      expect(dependencies.load, eventName).not.toHaveBeenCalled()
      event.url = `${DESKTOP_ORIGIN}/api/auth/github`
      contents.emit(eventName, event)
      expect(dependencies.signIn, eventName).not.toHaveBeenCalled()
    }
  }
  for (const url of [
    `${DESKTOP_ORIGIN}/frame-takeover`,
    'https://app.conductive.test/frame-takeover',
    `${DESKTOP_ORIGIN}/api/auth/github`,
  ]) {
    expect(popup({ url, referrer: { url: `${DESKTOP_ORIGIN}/` } })).toEqual({
      action: 'deny',
    })
    expect(dependencies.load).not.toHaveBeenCalled()
    expect(dependencies.signIn).not.toHaveBeenCalled()
  }
  main.url = 'https://untrusted.test/'
  contents.emit('will-navigate', {
    url: `${DESKTOP_ORIGIN}/foreign-main`,
    frame: main,
    initiator: main,
    preventDefault: vi.fn(),
  })
  expect(dependencies.load).not.toHaveBeenCalled()
  main.url = `${DESKTOP_ORIGIN}/`
  const trusted = {
    url: 'https://app.conductive.test/trusted',
    frame: main,
    initiator: main,
    preventDefault: vi.fn(),
  }
  contents.emit('will-navigate', trusted)
  expect(dependencies.load).toHaveBeenCalledExactlyOnceWith(
    `${DESKTOP_ORIGIN}/trusted`,
  )
  trusted.url = `${DESKTOP_ORIGIN}/api/auth/github`
  contents.emit('will-navigate', trusted)
  expect(dependencies.signIn).toHaveBeenCalledTimes(1)
  trusted.url = `${DESKTOP_ORIGIN}/api/auth/github?invite_code=K7QHM-3XP2R`
  contents.emit('will-navigate', trusted)
  expect(dependencies.signIn).toHaveBeenLastCalledWith('K7QHM-3XP2R')
  popup({ url: 'https://example.com/review' })
  expect(dependencies.external).toHaveBeenCalledExactlyOnceWith(
    'https://example.com/review',
  )
})

it('hands trusted preview popups to native navigation and rejects child launcher requests', () => {
  const appOrigin = 'https://app.conductive.test'
  const launcher =
    appOrigin + '/api/orgs/org/workspaces/workspace/previews/preview'
  expect(navigationTarget(launcher, appOrigin, 'trusted-main', true)).toEqual({
    action: 'load',
    url: launcher,
  })
  const main = { url: `${DESKTOP_ORIGIN}/` }
  const child = { url: 'https://preview.test/' }
  let popup: (details: { url: string }) => { action: 'deny' } = () => ({
    action: 'deny',
  })
  const contents = Object.assign(new EventEmitter(), {
    mainFrame: main,
    setWindowOpenHandler: (handler: typeof popup) => {
      popup = handler
    },
  })
  const dependencies = {
    load: vi.fn(async () => {}),
    external: vi.fn(async () => {}),
    signIn: vi.fn(async () => {}),
    preview: vi.fn(async () => {}),
    download: vi.fn(async () => {}),
    warn: vi.fn(),
  }
  installNavigation(contents, appOrigin, dependencies)
  const trusted = {
    url: launcher,
    frame: main,
    initiator: main,
    preventDefault: vi.fn(),
  }
  contents.emit('will-navigate', trusted)
  expect(trusted.preventDefault).toHaveBeenCalledTimes(1)
  expect(dependencies.preview).toHaveBeenCalledExactlyOnceWith(launcher)
  for (const initiator of [child, undefined]) {
    contents.emit('will-navigate', { ...trusted, initiator })
    expect(dependencies.preview).toHaveBeenCalledTimes(1)
  }
  expect(popup({ url: launcher })).toEqual({ action: 'deny' })
  expect(dependencies.preview).toHaveBeenCalledTimes(1)
  expect(dependencies.load).not.toHaveBeenCalled()
  expect(dependencies.external).not.toHaveBeenCalled()
})

it('downloads only an exact trusted main-frame address', () => {
  const appOrigin = 'https://app.conductive.test'
  const address =
    appOrigin +
    '/api/orgs/org/workspaces/workspace/files/download?path=reports%2Flarge.bin'
  expect(navigationTarget(address, appOrigin, 'trusted-main')).toEqual({
    action: 'download',
    url: address,
  })
  for (const [candidate, source, popup, action] of [
    [address, 'untrusted', false, 'drop'],
    [address, 'trusted-main', true, 'drop'],
    [address + '&extra=yes', 'trusted-main', false, 'external'],
    [address + '&path=other.bin', 'trusted-main', false, 'external'],
    [address + '#fragment', 'trusted-main', false, 'external'],
    [
      address.replace('/files/download', '/files/download/child'),
      'trusted-main',
      false,
      'external',
    ],
    [
      address.replace(appOrigin, 'https://other.test'),
      'trusted-main',
      false,
      'external',
    ],
    [
      address.replace('https://', 'https://user:password@'),
      'trusted-main',
      false,
      'drop',
    ],
  ] as const) {
    expect(
      navigationTarget(candidate, appOrigin, source, popup),
      candidate,
    ).toMatchObject({
      action,
    })
  }
})

it('does not start a download from a popup, frame, or redirect', () => {
  const appOrigin = 'https://app.conductive.test'
  const address =
    appOrigin +
    '/api/orgs/org/workspaces/workspace/files/download?path=large.bin'
  expect(navigationTarget(address, appOrigin, 'trusted-main', true)).toEqual({
    action: 'drop',
  })
  const main = { url: `${DESKTOP_ORIGIN}/` }
  const child = { url: 'https://preview.test/' }
  let popup: (details: { url: string }) => { action: 'deny' } = () => ({
    action: 'deny',
  })
  const contents = Object.assign(new EventEmitter(), {
    mainFrame: main,
    setWindowOpenHandler: (handler: typeof popup) => {
      popup = handler
    },
  })
  const dependencies = {
    load: vi.fn(async () => {}),
    external: vi.fn(async () => {}),
    signIn: vi.fn(async () => {}),
    preview: vi.fn(async () => {}),
    download: vi.fn(async () => {}),
    warn: vi.fn(),
  }
  installNavigation(contents, appOrigin, dependencies)
  const navigation = {
    url: address,
    frame: main,
    initiator: main,
    preventDefault: vi.fn(),
  }
  contents.emit('will-navigate', navigation)
  expect(navigation.preventDefault).toHaveBeenCalledOnce()
  expect(dependencies.download).toHaveBeenCalledExactlyOnceWith(address)

  const redirect = { ...navigation, preventDefault: vi.fn() }
  contents.emit('will-redirect', redirect)
  expect(redirect.preventDefault).toHaveBeenCalledOnce()
  expect(dependencies.download).toHaveBeenCalledOnce()

  contents.emit('will-navigate', {
    ...navigation,
    frame: child,
    preventDefault: vi.fn(),
  })
  expect(dependencies.download).toHaveBeenCalledOnce()
  contents.emit('will-frame-navigate', {
    ...navigation,
    frame: child,
    preventDefault: vi.fn(),
  })
  expect(dependencies.download).toHaveBeenCalledOnce()
  expect(popup({ url: address })).toEqual({ action: 'deny' })
  expect(dependencies.download).toHaveBeenCalledOnce()
})
