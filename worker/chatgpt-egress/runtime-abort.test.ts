import { createServer } from 'node:http'
import { Miniflare } from 'miniflare'
import { expect, it, onTestFinished } from 'vitest'

import { deferred } from '../model-gateway/http.test-support'
import { workerLibraryBundle } from '../test-support/test-bundles'

it('closes the upstream socket when the egress caller aborts before headers', async () => {
  const bundle = await workerLibraryBundle(
    'worker/chatgpt-egress/runtime-entry.test-support.ts',
  )
  const entered = deferred<string>()
  const closed = deferred<void>()
  const upstream = createServer((request, response) => {
    if (request.url === '/ready') {
      response.end('ready')
      return
    }
    request.resume()
    response.once('close', () => closed.resolve())
    entered.resolve(request.url ?? '')
  })
  onTestFinished(() => {
    upstream.closeAllConnections()
    return new Promise<void>((resolve, reject) =>
      upstream.close((error) => (error ? reject(error) : resolve())),
    )
  })
  await new Promise<void>((resolve) => upstream.listen(0, '127.0.0.1', resolve))
  const address = upstream.address()
  if (!address || typeof address === 'string')
    throw new Error('The test proxy has no port.')

  const runtime = new Miniflare({
    enableDevRegistry: false,
    telemetry: { enabled: false },
    cf: false,
    workers: [
      {
        config: {
          name: 'egress-caller-test',
          compatibilityDate: '2026-11-06',
          compatibilityFlags: ['enable_request_signal'],
          exports: {
            TestEgressCaller: { type: 'durable-object', storage: 'sqlite' },
          },
          env: {
            CALLER: {
              type: 'durable-object',
              worker: 'egress-caller-test',
              exportName: 'TestEgressCaller',
            },
            CHATGPT_EGRESS: { type: 'worker', worker: 'egress-abort-test' },
          },
          manifest: {
            mainModule: 'caller.js',
            modules: {
              'caller.js': {
                type: 'esm',
                contents:
                  "export { caller as default, TestEgressCaller } from './index.js'",
              },
              'index.js': { type: 'esm', contents: bundle },
            },
          },
        },
      },
      {
        config: {
          name: 'egress-abort-test',
          compatibilityDate: '2026-11-06',
          compatibilityFlags: ['enable_request_signal'],
          exports: {
            TestEgress: { type: 'durable-object', storage: 'sqlite' },
          },
          env: {
            EGRESS: {
              type: 'durable-object',
              worker: 'egress-abort-test',
              exportName: 'TestEgress',
            },
            VERSION: { type: 'json', value: { id: 'test-version' } },
            PROXY_ORIGIN: {
              type: 'text',
              value: `http://127.0.0.1:${address.port}`,
            },
          },
          manifest: {
            mainModule: 'index.js',
            modules: { 'index.js': { type: 'esm', contents: bundle } },
          },
        },
      },
    ],
  })
  onTestFinished(() => runtime.dispose())

  const path = '/backend-api/codex/images/generations?probe=abort'
  const url = new URL(path, await runtime.ready)
  const reply = runtime
    .dispatchFetch(url.href, { method: 'POST', body: '{}' })
    .then((value) => value.status)
  expect(await Promise.race([entered.promise, reply])).toBe(path)
  const abort = await runtime.dispatchFetch(new URL('/abort', url).href)
  expect(abort.status).toBe(204)
  expect(await reply).toBe(499)
  await closed.promise
})
