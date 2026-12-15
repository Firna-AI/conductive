import type { HttpFetch } from '../../env'
import type { TestHarness } from '../../test-support/harness'
import { FakeInstabox } from '../../test-support/fake-instabox'
import type { ProviderContractFixture } from '../contract-fixture.test-support'
import type { ProviderErrorKind } from '../errors'
import { InstaboxClient } from './client'
import {
  capabilityReply,
  runningMachine,
} from './contract-capabilities.test-support'
import { INSTABOX_PORT_COOKIE } from './ports'

/** Stable Instabox codes in place of the Boat codes of the shared cases. */
function providerCodeFor(code: string): string {
  if (code === 'agent_outdated') return 'operation_conflict'
  if (code === 'boat_direct_failed') return 'host_unavailable'
  return code
}

const failureStatus: Record<
  Exclude<ProviderErrorKind, 'invalid_response'>,
  number
> = {
  invalid_request: 400,
  unauthorized: 401,
  payment_required: 402,
  forbidden: 403,
  not_found: 404,
  conflict: 409,
  rate_limited: 429,
  unavailable: 503,
}

export function createInstaboxContractFixture(
  harness: TestHarness,
): ProviderContractFixture {
  const server = new FakeInstabox()
  const accountId = crypto.randomUUID()
  let networkFailure = false
  const send: HttpFetch = async (request) => {
    if (networkFailure) throw new Error(`network ${server.apiKey}`)
    return server.fetch(request)
  }
  const provider = new InstaboxClient({
    accountId,
    apiKey: server.apiKey,
    baseSnapshotId: 'sn_base',
    db: harness.env.DB,
    encryptionKey: harness.env.BOAT_KEY_ENCRYPTION_KEY,
    fetch: send,
  })
  return {
    provider,
    secret: server.apiKey,
    defaultProviderCode: 'internal',
    providerCodeFor,
    expectedPort: {
      origin: 'https://3000-sandbox-one.instabox.tech',
      credential: {
        headers: { Cookie: `${INSTABOX_PORT_COOKIE}=${server.portToken(1)}` },
        stripCookies: [INSTABOX_PORT_COOKIE],
        stripHeaders: [],
        stripQueryParameters: ['_token'],
      },
    },
    async given(reply) {
      server.failure = null
      server.response = null
      server.guest.response = null
      networkFailure = reply.kind === 'network_failure'
      if (reply.kind === 'network_failure') return
      if (reply.kind === 'failure') {
        server.failure = {
          status: failureStatus[reply.errorKind],
          code: providerCodeFor(reply.providerCode ?? 'internal'),
          retry: reply.retryAfterSeconds,
        }
        return
      }
      if (reply.kind === 'invalid' && reply.target === 'sandbox') {
        server.response = () =>
          Response.json({ id: 'sandbox-one', state: 'unknown' })
        return
      }
      if (reply.kind === 'snapshot') {
        runningMachine(server, reply.value.sourceSandboxId)
        return
      }
      if (reply.kind === 'sandbox') {
        await harness.env.DB.prepare(
          "INSERT INTO instabox_snapshots (provider_account, name, source_sandbox_id, snapshot_id, state) VALUES (?, 'org-image', 'sandbox-one', 'sn_org-image', 'ready')",
        )
          .bind(accountId)
          .run()
        return
      }
      if (capabilityReply(server, reply)) return
      throw new Error('Unknown Instabox contract capability.')
    },
    createIdentities: () =>
      server.requests
        .filter(
          (request) =>
            request.method === 'POST' &&
            new URL(request.url).pathname === '/v1/machines',
        )
        .map((request) => request.headers.get('Idempotency-Key')),
  }
}
