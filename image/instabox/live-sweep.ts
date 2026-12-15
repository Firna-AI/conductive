import { randomUUID } from 'node:crypto'

import { isRecord } from '../../worker/http'
import { readBoundedJson } from '../../worker/http/bounded-body'
import { CheckError } from '../live-input'
import { sleep } from './live-command'
import { word } from './live-provider'

const API = 'https://api.instabox.sh'
const MACHINE_ID = /^m_[a-z0-9]{1,62}$/
const SNAPSHOT_ID = /^sn_[a-z0-9]{1,62}$/

export interface ListedResource {
  id: string
  name: string
  state: string | null
}

function record(value: unknown): Record<string, unknown> | null {
  return isRecord(value) ? value : null
}

async function call(
  key: string,
  method: string,
  path: string,
  confirm?: string,
): Promise<{ status: number; value: unknown }> {
  const headers = new Headers({ 'X-API-Key': key, Accept: 'application/json' })
  if (confirm !== undefined) {
    headers.set('X-Confirm-Delete', confirm)
    headers.set('Idempotency-Key', randomUUID())
  }
  const response = await fetch(new URL(path, API), {
    method,
    headers,
    redirect: 'manual',
    signal: AbortSignal.timeout(40_000),
  })
  if (response.status === 204 || !response.ok) {
    await response.body?.cancel().catch(() => undefined)
    return { status: response.status, value: null }
  }
  return {
    status: response.status,
    value: await readBoundedJson(response.body, 1 << 20),
  }
}

function listed(items: unknown, id: RegExp, stateKey: string) {
  if (!Array.isArray(items))
    throw new CheckError('An Instabox list has an invalid shape.')
  return items.flatMap((item): ListedResource[] => {
    const value = record(item)
    if (!value || typeof value.id !== 'string' || !id.test(value.id)) return []
    if (typeof value.name !== 'string') return []
    return [{ id: value.id, name: value.name, state: word(value[stateKey]) }]
  })
}

export async function listMachines(key: string): Promise<ListedResource[]> {
  const machines: ListedResource[] = []
  let cursor: string | null = null
  for (let page = 0; page < 40; page++) {
    const query = new URLSearchParams({ limit: '50' })
    if (cursor) query.set('cursor', cursor)
    const reply = await call(key, 'GET', `/v1/machines?${query}`)
    const value = record(reply.value)
    if (reply.status !== 200)
      throw new CheckError(`The machine list failed with ${reply.status}.`)
    machines.push(
      ...listed(
        Array.isArray(reply.value) ? reply.value : value?.machines,
        MACHINE_ID,
        'state',
      ),
    )
    cursor = typeof value?.nextCursor === 'string' ? value.nextCursor : null
    if (!cursor) return machines
  }
  throw new CheckError('The machine list has too many pages.')
}

export async function listSnapshots(key: string): Promise<ListedResource[]> {
  const reply = await call(key, 'GET', '/v1/snapshots')
  if (reply.status !== 200)
    throw new CheckError(`The snapshot list failed with ${reply.status}.`)
  const value = record(reply.value)
  return listed(
    Array.isArray(reply.value) ? reply.value : value?.snapshots,
    SNAPSHOT_ID,
    'status',
  )
}

async function deleteMachine(key: string, id: string): Promise<boolean> {
  const reply = await call(key, 'DELETE', `/v1/machines/${id}`, id)
  if (reply.status === 404) return true
  if (reply.status !== 202 && reply.status !== 200) return false
  const operation = record(reply.value)?.id
  if (
    typeof operation !== 'string' ||
    !/^[A-Za-z0-9_-]{1,128}$/.test(operation)
  )
    return false
  for (let poll = 0; poll < 8; poll++) {
    const state = record(
      (await call(key, 'GET', `/v1/operations/${operation}?wait=25s`)).value,
    )?.state
    if (state === 'succeeded') return true
    if (state === 'failed') return false
    await sleep(1_000)
  }
  return false
}

async function deleteSnapshot(key: string, id: string): Promise<boolean> {
  const reply = await call(key, 'DELETE', `/v1/snapshots/${id}`, id)
  return reply.status === 204 || reply.status === 200 || reply.status === 404
}

/** A live name of the app's tools: `cnd-` or `conductive-cnd-`. */
function ours(item: ListedResource): boolean {
  return (
    item.state !== 'deleted' &&
    (item.name.startsWith('cnd-') || item.name.startsWith('conductive-cnd-'))
  )
}

/**
 * Deletes what the run left: only names that start with the run ID, and
 * Instabox snapshot names `conductive-<run ID>`. It then lists every `cnd-`
 * name that stays, with no other field than its ID and state.
 */
export async function sweep(key: string, runId: string) {
  const machineOf = (name: string) => name.startsWith(runId)
  const snapshotOf = (name: string) =>
    name.startsWith(runId) || name.startsWith(`conductive-${runId}`)
  const failed: string[] = []
  const deleted: string[] = []
  for (const machine of (await listMachines(key)).filter((item) =>
    machineOf(item.name),
  )) {
    if (await deleteMachine(key, machine.id)) deleted.push(machine.name)
    else failed.push(machine.name)
  }
  for (const snapshot of (await listSnapshots(key)).filter((item) =>
    snapshotOf(item.name),
  )) {
    if (await deleteSnapshot(key, snapshot.id)) deleted.push(snapshot.name)
    else failed.push(snapshot.name)
  }
  const machines = (await listMachines(key)).filter(ours)
  const snapshots = (await listSnapshots(key)).filter(ours)
  return {
    deleted,
    failed,
    remaining: { machines, snapshots },
    runLeft:
      machines.some((item) => machineOf(item.name)) ||
      snapshots.some((item) => snapshotOf(item.name)),
  }
}
