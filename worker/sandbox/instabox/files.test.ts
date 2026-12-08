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
