import { expect, it, onTestFinished } from 'vitest'

import { fakeInstaboxEvents } from '../../test-support/fake-instabox-events'
import { heldOperation } from '../../test-support/held-operation'
import { outcome } from '../body-timeout.test-support'
import { supervisorPaths } from '../machine/command-paths'
import { runningMachine } from './contract-capabilities.test-support'
import { helperCommands, instaboxFixture, sent } from './client.test-support'

const fixture = instaboxFixture()

it('runs a waiting command as one streamed exec that Instabox keeps no record of', async () => {
  const { server, client } = await fixture()
  runningMachine(server)
  server.guest.chunkBytes = 3
  server.guest.result = {
    exitCode: 2,
    stdout: 'é line\n',
    stderr: 'warning\n',
    timedOut: false,
  }

  await expect(client.runCommand('sandbox-one', 'npm test')).resolves.toEqual({
    exitCode: 2,
    stdout: 'é line\n',
    stderr: 'warning\n',
    timedOut: false,
  })

  const [exec] = sent(server, 'POST', '/v1/machines/sandbox-one/exec')
  expect(exec.body).toEqual({
    cmd: 'npm test',
    cwd: '/home/user',
    timeoutSeconds: 600,
    noHistory: true,
  })
  expect(exec.request.headers.get('Accept')).toBe('text/event-stream')
})

it('refuses a command stream above 18 MiB and cancels its first overflowing chunk', async () => {
  const { server, client } = await fixture()
  runningMachine(server)
  let cancelled = 0
  const chunk = new TextEncoder().encode(
    `event: stdout\ndata: {"data":"${'x'.repeat(1_048_000)}"}\n\n`,
  )
  server.guest.response = () =>
    new Response(
      new ReadableStream<Uint8Array>({
        pull(controller) {
          controller.enqueue(chunk)
        },
        cancel() {
          cancelled++
        },
      }),
      { headers: { 'Content-Type': 'text/event-stream' } },
    )

  await expect(client.runCommand('sandbox-one', 'yes')).rejects.toMatchObject({
    status: 502,
    code: 'command_output_too_large',
    message: 'The command output is too large.',
  })
  expect(cancelled).toBe(1)
})

it('starts the detached supervisor as root and ignores sudo output before its start line', async () => {
  const { server, client } = await fixture()
  runningMachine(server)
  server.guest.response = () =>
    fakeInstaboxEvents([
      { event: 'stderr', data: { data: 'sudo: unable to resolve host\n' } },
      {
        event: 'stdout',
        data: { data: '{"pid":4321}\n{"processId":77,"pid":4321}\n' },
      },
      { event: 'exit', data: { exitCode: 0, timedOut: false } },
    ])

  await expect(
    client.startCommand('sandbox-one', 'npm run build'),
  ).resolves.toEqual({ processId: 77 })

  const [helper] = helperCommands(server)
  expect(helper.argv.slice(0, 4)).toEqual([
    'sudo',
    '-n',
    '/usr/bin/python3',
    '-c',
  ])
  expect(helper.argv[5]).toBe('detach')
  expect(JSON.parse(helper.argv[7])).toEqual({
    kind: 'command',
    command: 'npm run build',
    user: 'user',
    timeoutSeconds: 0,
  })
  expect(helper.body).toMatchObject({ timeoutSeconds: 30, noHistory: true })
})

it('does not wake a machine that does not run for a command, a file read, or a port', async () => {
  const { server, client } = await fixture()
  runningMachine(server)
  await client.stop('sandbox-one', 'cold')

  await expect(client.runCommand('sandbox-one', 'ls')).rejects.toMatchObject({
    kind: 'conflict',
    status: 409,
  })
  await expect(
    client.fileInfo('sandbox-one', '/home/user'),
  ).rejects.toMatchObject({ kind: 'conflict', status: 409 })
  await expect(
    client.privatePort('sandbox-one', 7682, 'localhost'),
  ).rejects.toMatchObject({ kind: 'conflict', status: 409 })

  expect(
    server.requests.some((request) =>
      /\/(exec|files\/content|ports)$/.test(new URL(request.url).pathname),
    ),
  ).toBe(false)
})

it('reads the command records, then the output sizes, then the new output, each pair at the same time', async () => {
  const names = new Map(
    (['meta.json', 'exit.json', 'stdout', 'stderr'] as const).map((name) => [
      supervisorPaths.commandFile(77, name),
      name,
    ]),
  )
  const batches: string[][] = []
  let held: { name: string; release: () => void }[] = []
  const { server, client } = await fixture({
    fetch: (server) => async (request) => {
      const name = names.get(
        new URL(request.url).searchParams.get('path') ?? '',
      )
      if (name)
        await new Promise<void>((release) => {
          held.push({ name, release })
          // A read that starts with this one joins it before the next turn.
          if (held.length === 1)
            setImmediate(() => {
              batches.push(held.map((read) => read.name).sort())
              const batch = held
              held = []
              for (const read of batch) read.release()
            })
        })
      return server.fetch(request)
    },
  })
  runningMachine(server)
  server.guest.setJob({
    processId: 77,
    state: 'exited',
    running: false,
    exitCode: 0,
    timedOut: false,
    stdout: 'compiled\n',
    stderr: 'warning\n',
    stdoutOffset: 0,
    stderrOffset: 0,
    stdoutNextOffset: 9,
    stderrNextOffset: 8,
    more: false,
  })

  await expect(
    client.getCommandStatus('sandbox-one', 77, {
      stdoutOffset: 0,
      stderrOffset: 0,
    }),
  ).resolves.toMatchObject({
    state: 'exited',
    exitCode: 0,
    stdout: 'compiled\n',
    stderr: 'warning\n',
  })
  expect(batches).toEqual([
    ['exit.json', 'meta.json'],
    ['stderr', 'stdout'],
    ['stderr', 'stdout'],
  ])
})

it('takes lost from a missing command record at once, and the exit read error from a running one', async () => {
  const exitPath = supervisorPaths.commandFile(77, 'exit.json')
  const unavailable = () =>
    new Response('{"code":"unavailable"}', { status: 503 })
  const gate = heldOperation()
  onTestFinished(gate.release)
  const missing = await fixture({
    fetch: (server) => async (request) => {
      if (new URL(request.url).searchParams.get('path') !== exitPath)
        return server.fetch(request)
      await gate.wait()
      return unavailable()
    },
  })
  runningMachine(missing.server)

  const lost = outcome(
    missing.client.getCommandStatus('sandbox-one', 77, {
      stdoutOffset: 0,
      stderrOffset: 0,
    }),
  )
  await gate.entered
  await new Promise((resolve) => setImmediate(resolve))
  expect(lost.settled()).toBe(true)
  gate.release()
  expect(await lost.result).toMatchObject({
    value: { processId: 77, state: 'lost', running: false },
  })

  const running = await fixture({
    fetch: (server) => async (request) =>
      new URL(request.url).searchParams.get('path') === exitPath
        ? unavailable()
        : server.fetch(request),
  })
  runningMachine(running.server)
  running.server.guest.setJob({
    processId: 77,
    state: 'running',
    running: true,
    exitCode: null,
    timedOut: null,
    stdout: '',
    stderr: '',
    stdoutOffset: 0,
    stderrOffset: 0,
    stdoutNextOffset: 0,
    stderrNextOffset: 0,
    more: false,
  })
  await expect(
    running.client.getCommandStatus('sandbox-one', 77, {
      stdoutOffset: 0,
      stderrOffset: 0,
    }),
  ).rejects.toMatchObject({ kind: 'unavailable', status: 503 })
})
