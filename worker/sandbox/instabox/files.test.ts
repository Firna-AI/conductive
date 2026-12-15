import { expect, it } from 'vitest'

import { runningMachine } from './contract-capabilities.test-support'
import { instaboxFixture, sent } from './client.test-support'

const fixture = instaboxFixture()

it('reads folder and empty file metadata from one-byte range replies', async () => {
  const { server, client } = await fixture()
  runningMachine(server)
  server.guest.directories.add('/home/user/repos')
  server.guest.files.set('/home/user/empty.txt', new Uint8Array())

  await expect(
    client.fileInfo('sandbox-one', '/home/user/repos'),
  ).resolves.toEqual({
    path: '/home/user/repos',
    sizeBytes: 0,
    isDirectory: true,
  })
  await expect(
    client.fileInfo('sandbox-one', '/home/user/empty.txt'),
  ).resolves.toEqual({
    path: '/home/user/empty.txt',
    sizeBytes: 0,
    isDirectory: false,
  })

  const reads = sent(server, 'GET', '/v1/machines/sandbox-one/files/content')
  expect(
    reads.map(({ request }) => [
      new URL(request.url).searchParams.get('path'),
      request.headers.get('Range'),
    ]),
  ).toEqual([
    ['/home/user/repos', 'bytes=0-0'],
    ['/home/user/empty.txt', 'bytes=0-0'],
  ])
})

it('reads the documented 416 of an empty file as size 0, also with no path header', async () => {
  const { server, client } = await fixture({
    fetch: (server) => async (request) =>
      new URL(request.url).pathname.endsWith('/files/content')
        ? new Response(null, {
            status: 416,
            headers: { 'Content-Range': 'bytes */0' },
          })
        : server.fetch(request),
  })
  runningMachine(server)

  await expect(
    client.fileInfo('sandbox-one', '/home/user/empty.txt'),
  ).resolves.toEqual({
    path: '/home/user/empty.txt',
    sizeBytes: 0,
    isDirectory: false,
  })
})

it('reads a file through a link when the guest confirms the reported path', async () => {
  const { server, client } = await fixture()
  runningMachine(server)
  const link = '/home/user/link.txt'
  server.guest.files.set(link, new TextEncoder().encode('linked'))
  server.guest.paths.set(link, '/home/user/real.txt')
  server.guest.links.set(link, '/home/user/real.txt')

  await expect(client.fileInfo('sandbox-one', link)).resolves.toEqual({
    path: link,
    sizeBytes: 6,
    isDirectory: false,
  })
  await expect(client.readFile('sandbox-one', link, 64)).resolves.toEqual({
    kind: 'file',
    file: { path: link, sizeBytes: 6, encoding: 'base64', content: 'bGlua2Vk' },
  })
})
