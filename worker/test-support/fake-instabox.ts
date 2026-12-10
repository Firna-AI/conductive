import type { HttpFetch } from '../env'
import { fakeInstaboxError } from './fake-instabox-events'
import { FakeInstaboxGuest } from './fake-instabox-guest'
import {
  machineReply,
  type FakeMachine,
  type FakeMachineState,
} from './fake-instabox-machine'
import { FakeOperations } from './fake-instabox-operations'

interface Reply {
  readonly fingerprint: string
  readonly status: number
  readonly body: unknown
}

function record(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? Object.fromEntries(Object.entries(value))
    : {}
}

/** The Instabox API at its fixed origin, in memory, with idempotent changes. */
export class FakeInstabox {
  readonly guest = new FakeInstaboxGuest()
  readonly requests: Request[] = []
  readonly bodies: unknown[] = []
  readonly machines = new Map<string, FakeMachine>()
  readonly snapshots = new Map<string, { name: string; status: string }>()
  readonly ports = new Map<string, number>()
  /** Set `operations.states` to keep the next changes in progress. */
  readonly operations = new FakeOperations()
  private readonly replies = new Map<string, Reply>()
  apiKey = 'ibk_fake-instabox-key'
  tokens = 0
  nextMachineId = 'sandbox-one'
  now = '2026-12-08T10:00:00.000Z'
  /** The state of each operation that has ended. */
  operationState: 'succeeded' | 'running' | 'failed' = 'succeeded'
  /** The code of a failed operation. */
  operationErrorCode = 'no_capacity'
  /** A start of a paused machine cannot bring its programs back. */
  restoreFails = false
  /** A create or a start ends with a machine that still boots, not ready. */
  stillBooting = false
  response: (() => Response) | null = null
  failure: { status: number; code: string; retry?: number | null } | null = null

  portToken(count = this.tokens): string {
    return `ibp_fake-port-token-${count}`
  }

  fetch: HttpFetch = async (request) => {
    this.requests.push(request.clone())
    const raw = request.method === 'GET' ? '' : await request.text()
    const body: unknown = raw ? JSON.parse(raw) : null
    this.bodies.push(body)
    if (this.response) return this.response()
    if (this.failure)
      return fakeInstaboxError(
        this.failure.status,
        this.failure.code,
        this.apiKey,
        this.failure.retry === undefined ? 3 : this.failure.retry,
      )
    const url = new URL(request.url)
    if (url.origin !== 'https://api.instabox.sh')
      throw new Error('Unexpected Instabox origin')
    if (request.headers.get('X-API-Key') !== this.apiKey)
      return fakeInstaboxError(401, 'invalid_key', this.apiKey)
    const key = request.headers.get('Idempotency-Key')
    const fingerprint = `${request.method} ${url.pathname} ${raw}`
    const replay = key === null ? undefined : this.replies.get(key)
    if (replay && replay.fingerprint !== fingerprint)
      return fakeInstaboxError(409, 'idempotency_conflict', key ?? '')
    if (replay) return Response.json(replay.body, { status: replay.status })
    const response = this.route(request, url, record(body))
    if (key !== null && response.ok && response.status !== 204)
      this.replies.set(key, {
        fingerprint,
        status: response.status,
        body: await response.clone().json(),
      })
    return this.dated(response)
  }

  private dated(response: Response): Response {
    const headers = new Headers(response.headers)
    headers.set('Date', new Date(this.now).toUTCString())
    return new Response(response.body, { status: response.status, headers })
  }

  private route(
    request: Request,
    url: URL,
    body: Record<string, unknown>,
  ): Response {
    const [, , kind, id = '', action] = url.pathname.split('/')
    if (kind === 'operations') return this.operation(id)
    if (kind === 'snapshots') return this.snapshot(request.method, id)
    if (url.pathname === '/v1/machines' && request.method === 'POST')
      return this.create(body)
    const machine = [...this.machines.values()].find(
      (candidate) => candidate.id === id || candidate.name === id,
    )
    if (!machine) return fakeInstaboxError(404, 'not_found', id)
    if (action === 'exec')
      return this.guest.exec(
        body,
        request.headers.get('Accept') === 'text/event-stream',
      )
    if (action === 'files')
      return this.guest.file(
        url.searchParams.get('path') ?? '',
        request.headers.get('Range'),
      )
    if (action === 'ports') return this.publish(machine, body)
    if (action === 'snapshots') return this.save(machine, body)
    if (action === 'start' || action === 'stop' || action === 'suspend')
      return this.change(machine, action, body.discardMemory === true)
    if (request.method === 'PATCH') {
      if (typeof body.persistentDiskGiB === 'number')
        machine.persistentDiskGiB = body.persistentDiskGiB
      if (typeof body.maxRunMinutes === 'number')
        machine.maxRunMinutes = body.maxRunMinutes
      return Response.json(machineReply(machine))
    }
    if (request.method === 'DELETE') {
      if (request.headers.get('X-Confirm-Delete') !== machine.id)
        return fakeInstaboxError(409, 'delete_confirmation_required', id)
      return this.accepted(machine, 'delete', 'deleting', () =>
        this.machines.delete(machine.id),
      )
    }
    return Response.json(machineReply(machine))
  }

  private create(body: Record<string, unknown>): Response {
    const machine: FakeMachine = {
      id: this.nextMachineId,
      name: typeof body.name === 'string' ? body.name : 'machine',
      state: 'creating',
      ready: false,
      metadata: Object.fromEntries(
        Object.entries(record(body.metadata)).filter(
          (entry): entry is [string, string] => typeof entry[1] === 'string',
        ),
      ),
      persistentDiskGiB: 20,
      runStartedAt: null,
      maxRunMinutes: Number(body.maxRunMinutes ?? -1),
    }
    this.machines.set(machine.id, machine)
    return this.accepted(machine, 'create', 'creating', () => {
      machine.state = 'running'
      machine.ready = !this.stillBooting
      machine.runStartedAt = this.now
    })
  }

  /**
   * Start, stop, and suspend, with the memory rules of Instabox. A machine
   * refuses each of them while an operation on it is in progress.
   */
  private change(
    machine: FakeMachine,
    action: 'start' | 'stop' | 'suspend',
    discard: boolean,
  ): Response {
    if (machine.operationId)
      return fakeInstaboxError(409, 'operation_conflict', machine.id)
    const paused = machine.state === 'suspended'
    if (action === 'stop' && paused && discard && machine.synced === false)
      return fakeInstaboxError(409, 'operation_conflict', machine.id, 5)
    if (action !== 'start' && machine.state !== 'running' && !discard)
      return fakeInstaboxError(409, 'operation_conflict', machine.id)
    const restores = paused && machine.memory === true
    const transitional: FakeMachineState =
      action === 'start'
        ? restores
          ? 'resuming'
          : 'starting'
        : action === 'stop'
          ? 'stopping'
          : 'suspending'
    return this.accepted(machine, action, transitional, () => {
      if (action === 'start')
        machine.processesPreserved = restores ? !this.restoreFails : undefined
      machine.memory = action === 'suspend'
      machine.state =
        action === 'start'
          ? 'running'
          : action === 'stop'
            ? 'stopped'
            : 'suspended'
      machine.ready = action === 'start' && !this.stillBooting
      machine.runStartedAt = action === 'start' ? this.now : null
    })
  }

  private accepted(
    machine: FakeMachine,
    type: string,
    transitional: FakeMachineState,
    end: () => void,
  ): Response {
    const id = this.operations.begin(machine, transitional, end)
    return Response.json(
      { id, machineId: machine.id, type, state: 'queued', error: null },
      { status: 202 },
    )
  }

  private operation(id: string): Response {
    const read = this.operations.read(id)
    if (!read) return fakeInstaboxError(404, 'not_found', id)
    const { machineId, progress } = read
    if (progress)
      return Response.json({ id, machineId, state: progress, error: null })
    const machine = this.machines.get(machineId)
    return Response.json({
      id,
      machineId,
      state: this.operationState,
      error:
        this.operationState === 'failed'
          ? {
              code: this.operationErrorCode,
              message: this.apiKey,
              retryAfterSeconds: 60,
            }
          : null,
      ...(machine && this.operationState === 'succeeded'
        ? { machine: machineReply(machine) }
        : {}),
    })
  }

  private publish(machine: FakeMachine, body: Record<string, unknown>) {
    const port = Number(body.port)
    const key = `${machine.id}:${port}`
    const created = !this.ports.has(key)
    const token = created || body.rotateToken === true
    if (token) this.ports.set(key, ++this.tokens)
    return Response.json(
      {
        id: `pv-${this.tokens}`,
        machineId: machine.id,
        port,
        name: `Port ${port}`,
        access: 'private',
        url: `https://${port}-${machine.id.replace(/^m_/, '')}.instabox.tech`,
        ...(token ? { token: this.portToken() } : {}),
      },
      { status: created ? 201 : 200 },
    )
  }

  private save(machine: FakeMachine, body: Record<string, unknown>) {
    const name = String(body.name)
    const id = `sn_${this.snapshots.size + 1}`
    const status = machine.state === 'stopped' ? 'ready' : 'pending'
    this.snapshots.set(id, { name, status })
    return Response.json(
      { id, name, sourceMachineId: machine.id, status },
      { status: status === 'ready' ? 201 : 202 },
    )
  }

  private snapshot(method: string, id: string): Response {
    const snapshot = this.snapshots.get(id)
    if (!snapshot) return fakeInstaboxError(404, 'not_found', id)
    if (method === 'DELETE') {
      this.snapshots.delete(id)
      return new Response(null, { status: 204 })
    }
    return Response.json({ id, ...snapshot })
  }
}
