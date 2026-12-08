import type { HttpFetch } from '../env'
import { fakeInstaboxError } from './fake-instabox-events'
import { FakeInstaboxGuest } from './fake-instabox-guest'

export interface FakeMachine {
  id: string
  name: string
  state: 'running' | 'stopped' | 'suspended' | 'stopping' | 'error'
  ready: boolean
  metadata: Record<string, string>
  persistentDiskGiB: number
  runStartedAt: string | null
  maxRunMinutes: number
  /** Whether a suspend kept memory that a start brings back. */
  memory?: boolean
  /** False while the paused state is still saved, as Instabox reports. */
  synced?: boolean
  processesPreserved?: boolean
}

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
  readonly operations = new Map<string, string>()
  private readonly replies = new Map<string, Reply>()
  apiKey = 'ibk_fake-instabox-key'
  tokens = 0
  nextMachineId = 'sandbox-one'
  now = '2026-12-08T10:00:00.000Z'
  operationState: 'succeeded' | 'running' | 'failed' = 'succeeded'
  /** A start of a paused machine cannot bring its programs back. */
  restoreFails = false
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
      return Response.json(this.machine(machine))
    }
    if (request.method === 'DELETE') {
      if (request.headers.get('X-Confirm-Delete') !== machine.id)
        return fakeInstaboxError(409, 'delete_confirmation_required', id)
      this.machines.delete(machine.id)
      return this.accepted(machine.id, 'delete')
    }
    return Response.json(this.machine(machine))
  }

  private create(body: Record<string, unknown>): Response {
    const machine: FakeMachine = {
      id: this.nextMachineId,
      name: typeof body.name === 'string' ? body.name : 'machine',
      state: 'running',
      ready: true,
      metadata: Object.fromEntries(
        Object.entries(record(body.metadata)).filter(
          (entry): entry is [string, string] => typeof entry[1] === 'string',
        ),
      ),
      persistentDiskGiB: 20,
      runStartedAt: this.now,
      maxRunMinutes: Number(body.maxRunMinutes ?? -1),
    }
    this.machines.set(machine.id, machine)
    return this.accepted(machine.id, 'create')
  }

  /** Start, stop, and suspend, with the memory rules of Instabox. */
  private change(
    machine: FakeMachine,
    action: 'start' | 'stop' | 'suspend',
    discard: boolean,
  ): Response {
    const paused = machine.state === 'suspended'
    if (action === 'stop' && paused && discard && machine.synced === false)
      return fakeInstaboxError(409, 'operation_conflict', machine.id, 5)
    if (action !== 'start' && machine.state !== 'running' && !discard)
      return fakeInstaboxError(409, 'operation_conflict', machine.id)
    if (action === 'start')
      machine.processesPreserved =
        paused && machine.memory === true ? !this.restoreFails : undefined
    machine.memory = action === 'suspend'
    machine.state =
      action === 'start'
        ? 'running'
        : action === 'stop'
          ? 'stopped'
          : 'suspended'
    machine.ready = action === 'start'
    machine.runStartedAt = action === 'start' ? this.now : null
    return this.accepted(machine.id, action)
  }

  private accepted(machineId: string, type: string): Response {
    const id = `op_${this.operations.size + 1}`
    this.operations.set(id, machineId)
    return Response.json(
      { id, machineId, type, state: 'queued', error: null },
      { status: 202 },
    )
  }

  private operation(id: string): Response {
    const machineId = this.operations.get(id)
    if (machineId === undefined) return fakeInstaboxError(404, 'not_found', id)
    const machine = this.machines.get(machineId)
    return Response.json({
      id,
      machineId,
      state: this.operationState,
      error:
        this.operationState === 'failed'
          ? { code: 'no_capacity', message: this.apiKey, retryAfterSeconds: 60 }
          : null,
      ...(machine && this.operationState === 'succeeded'
        ? { machine: this.machine(machine) }
        : {}),
    })
  }

  machine(machine: FakeMachine) {
    return {
      id: machine.id,
      name: machine.name,
      state: machine.state,
      operationId: null,
      runtime: {
        ready: machine.ready,
        ...(machine.processesPreserved === undefined
          ? {}
          : { processesPreserved: machine.processesPreserved }),
      },
      storage: {
        sizeGiB: machine.persistentDiskGiB,
        mountPath: '/data',
        persistent: true,
        synced: machine.synced ?? true,
      },
      spec: {
        vcpus: 4,
        memMiB: 8192,
        persistentDiskGiB: machine.persistentDiskGiB,
      },
      metadata: machine.metadata,
      runStartedAt: machine.runStartedAt,
      maxRunMinutes: machine.maxRunMinutes,
      autoSuspendAfterSeconds: null,
    }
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
