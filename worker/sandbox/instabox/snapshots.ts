import { ProviderError } from '../errors'
import type { SavedSnapshot } from '../provider'
import type { InstaboxContext } from './context'
import { invalidResponse, pendingOperation } from './errors'
import { discardMemory, stopSandbox } from './lifecycle'
import { getMachine } from './operations'
import { readSnapshot } from './parsers'
import {
  claimSnapshot,
  readSnapshotRecord,
  recordSnapshot,
  retireSnapshot,
} from './snapshot-data'

const SNAPSHOT_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/

/** The Instabox name of an app snapshot, marked as the app's own. */
function providerName(name: string): string {
  const value = `conductive-${name}`
  if (!SNAPSHOT_NAME.test(value))
    throw new ProviderError('invalid_request', 400)
  return value
}

/** The same key for each save of one name, so a retry gets the first reply. */
async function saveKey(context: InstaboxContext, name: string) {
  const digest = new Uint8Array(
    await crypto.subtle.digest(
      'SHA-256',
      new TextEncoder().encode(JSON.stringify([context.accountId, name])),
    ),
  )
  return `snapshot-${[...digest].map((byte) => byte.toString(16).padStart(2, '0')).join('')}`
}

async function dispatchSave(
  context: InstaboxContext,
  machine: string,
  name: string,
) {
  const reply = await context.control.json(
    { operation: 'saveSnapshot', machineId: machine },
    {
      body: { name: providerName(name) },
      idempotencyKey: await saveKey(context, name),
    },
  )
  return readSnapshot(reply.value)
}

async function deleteProviderSnapshot(
  context: InstaboxContext,
  id: string,
): Promise<void> {
  try {
    await context.control.json(
      { operation: 'deleteSnapshot', snapshotId: id },
      { idempotencyKey: crypto.randomUUID(), confirmDelete: id },
    )
  } catch (error) {
    if (!(error instanceof ProviderError && error.kind === 'not_found'))
      throw error
  }
}

/**
 * A cold stop before each save, so that no snapshot misses an unflushed
 * write or holds memory. A machine that the backstop paused loses that
 * memory first.
 */
async function stopForSave(context: InstaboxContext, id: string) {
  let machine = await getMachine(context, id)
  if (machine.state === 'running') {
    await stopSandbox(context, id, 'cold')
    machine = await getMachine(context, id)
  } else if (machine.state === 'suspended')
    machine = await discardMemory(context, machine)
  if (machine.state !== 'stopped') pendingOperation()
}

function status(
  value: 'ready' | 'pending' | 'failed',
): SavedSnapshot['status'] {
  return value === 'pending' ? 'saving' : value
}

export async function saveSnapshot(
  context: InstaboxContext,
  sandboxId: string,
  name: string,
): Promise<SavedSnapshot> {
  const { db, accountId } = context
  const previous = await readSnapshotRecord(db, accountId, name)
  if (previous?.state === 'deleted') throw new ProviderError('not_found', 404)
  const sourceSandboxId = previous?.sourceSandboxId || sandboxId
  if (previous?.state === 'ready')
    return { name, sourceSandboxId, status: 'ready' }
  await claimSnapshot(db, accountId, name, sourceSandboxId)
  await stopForSave(context, sourceSandboxId)
  const snapshot = await dispatchSave(context, sourceSandboxId, name)
  const state = snapshot.status === 'ready' ? 'ready' : 'pending'
  if (!(await recordSnapshot(db, accountId, name, snapshot.id, state))) {
    // A delete of the name won the race. Its snapshot must not stay behind.
    await deleteProviderSnapshot(context, snapshot.id)
    throw new ProviderError('not_found', 404)
  }
  return { name, sourceSandboxId, status: status(snapshot.status) }
}

/**
 * A row without an ID gives 404, so the caller saves again with the same
 * key. That save sends the first request or replays it.
 */
export async function getSnapshot(
  context: InstaboxContext,
  name: string,
): Promise<SavedSnapshot> {
  const row = await readSnapshotRecord(context.db, context.accountId, name)
  if (!row || row.state === 'deleted' || !row.snapshotId)
    throw new ProviderError('not_found', 404)
  const reply = await context.control.json({
    operation: 'getSnapshot',
    snapshotId: row.snapshotId,
  })
  const snapshot = readSnapshot(reply.value)
  if (snapshot.id !== row.snapshotId) return invalidResponse()
  if (snapshot.status === 'ready' && row.state !== 'ready')
    await recordSnapshot(
      context.db,
      context.accountId,
      name,
      snapshot.id,
      'ready',
    )
  return {
    name,
    sourceSandboxId: row.sourceSandboxId,
    status: status(snapshot.status),
  }
}

export async function deleteSnapshot(
  context: InstaboxContext,
  name: string,
): Promise<void> {
  const row = await readSnapshotRecord(context.db, context.accountId, name)
  if (row?.state === 'deleted') return
  let id = row?.snapshotId ?? null
  if (row && !id) {
    // The save with the same key gives the missing ID. That save sends the
    // first request or replays one whose reply was lost.
    try {
      id = (await dispatchSave(context, row.sourceSandboxId, name)).id
    } catch (error) {
      if (!(error instanceof ProviderError && error.kind === 'not_found'))
        throw error
    }
  }
  if (id) await deleteProviderSnapshot(context, id)
  await retireSnapshot(context.db, context.accountId, name)
}
