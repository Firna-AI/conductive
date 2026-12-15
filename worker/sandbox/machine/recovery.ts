import { ProviderError } from '../errors'
import type { Sandbox } from '../provider'

export interface MachineRecoveryRecord {
  state: 'pending' | 'ready' | 'retryable' | 'rejected' | 'deleted'
  machineId: string | null
}

export interface MachineRecoveryOperations {
  findMachine(): Promise<string | null>
  getMachine(machineId: string): Promise<Sandbox>
  completeMachine(machineId: string): Promise<void>
  /** Gets the ready machine that `getMachine` read, so it needs no new read. */
  recoverReadyMachine(
    machine: Sandbox,
    record: MachineRecoveryRecord,
  ): Promise<Sandbox>
}

/** Resolves a dispatched machine identity before a provider mutation is retried. */
export async function recoverMachineIdentity(
  record: MachineRecoveryRecord | null,
  operations: MachineRecoveryOperations,
): Promise<Sandbox> {
  if (!record) throw new ProviderError('invalid_response', 502)
  if (record.state === 'deleted') throw new ProviderError('not_found', 404)
  const machineId = record.machineId ?? (await operations.findMachine())
  if (!machineId) throw new ProviderError('unavailable', 503)
  const machine = await operations.getMachine(machineId)
  if (machine.state !== 'ready') {
    await operations.completeMachine(machineId)
    return machine
  }
  return operations.recoverReadyMachine(machine, record)
}
