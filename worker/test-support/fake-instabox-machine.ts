/** The eleven machine states of Instabox. */
export type FakeMachineState =
  | 'creating'
  | 'starting'
  | 'running'
  | 'stopping'
  | 'stopped'
  | 'suspending'
  | 'suspended'
  | 'resuming'
  | 'deleting'
  | 'deleted'
  | 'error'

export interface FakeMachine {
  id: string
  name: string
  state: FakeMachineState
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
  /** The operation in progress on the machine, or none. */
  operationId?: string | null
}

/** The machine as the Instabox API returns it. */
export function machineReply(machine: FakeMachine) {
  return {
    id: machine.id,
    name: machine.name,
    state: machine.state,
    operationId: machine.operationId ?? null,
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
