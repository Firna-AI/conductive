import { expect, it } from 'vitest'

import { isRecord } from '../../http'
import { fakeInstaboxEvents } from '../../test-support/fake-instabox-events'
import {
  createInput,
  helperCommands,
  instaboxFixture,
} from './client.test-support'

const fixture = instaboxFixture()

it('writes the env file in one guest call as the user with the values only on its command input', async () => {
  const { server, client } = await fixture()
  const env = { ...createInput.env, GREETING: 'héllo' }
  const content =
    "export 'WORKSPACE_TOKEN=workspace-secret'\nexport 'GREETING=héllo'\n"

  await client.create({ ...createInput, env })

  expect(server.guest.environmentContents).toEqual([content])
  expect(server.guest.helpers.map(({ kind }) => kind)).toEqual([
    'environment_write',
  ])
  const helpers = helperCommands(server)
  expect(helpers.map(({ argv }) => argv.slice(0, 2))).toEqual([
    ['/usr/bin/python3', '-c'],
  ])
  expect(server.guest.helpers[0].helper).toBe(helpers[0].argv.at(-2))
  expect(helpers[0].body).toMatchObject({
    stdin: content,
    noHistory: true,
  })
  for (const value of Object.values(env)) {
    expect(helpers[0].argv.join('\0')).not.toContain(value)
  }
})

it('rejects env input over 1 MiB before sending any guest command', async () => {
  const { server, client } = await fixture()
  const env = { GREETING: 'é'.repeat(524_288) }

  await expect(client.create({ ...createInput, env })).rejects.toMatchObject({
    kind: 'invalid_request',
    status: 400,
  })
  expect(helperCommands(server)).toHaveLength(0)
})

it.each([
  { result: 'a nonzero exit', exit: { exitCode: 1, timedOut: false } },
  { result: 'a timed-out zero exit', exit: { exitCode: 0, timedOut: true } },
])(
  'fails create and cleans up the env write after $result',
  async ({ exit }) => {
    const { server, client } = await fixture()
    server.guest.response = () => {
      server.guest.response = null
      return fakeInstaboxEvents([
        { event: 'stdout', data: { data: '{"pid":4321}\n' } },
        { event: 'exit', data: exit },
      ])
    }

    await expect(client.create(createInput)).rejects.toMatchObject({
      kind: 'unavailable',
      status: 503,
    })
    const commands = helperCommands(server).map(({ argv }) => {
      const config: unknown = JSON.parse(argv.at(-1) ?? '')
      if (!isRecord(config)) throw new Error('Missing helper config.')
      return { kind: config.kind, temporary: config.temporary }
    })
    expect(commands).toEqual([
      { kind: 'environment_write', temporary: expect.stringMatching(/\S/) },
      { kind: 'environment_cleanup', temporary: commands[0]?.temporary },
    ])
  },
)
