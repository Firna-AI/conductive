import type { FakeMachine, FakeMachineState } from './fake-instabox-machine'

/** The state of an operation that has not ended. */
export type FakeOperationProgress = 'queued' | 'running'

/** One read of an operation: its machine and, while it runs, its state. */
export interface FakeOperationRead {
  readonly machineId: string
  readonly progress: FakeOperationProgress | null
}

/** The operations of the fake Instabox API, which tests can hold open. */
export class FakeOperations {
  /**
   * The states that the reads of an operation in progress report, in order.
   * A change that starts while this list is not empty stays in progress: its
   * machine shows the transitional state, no readiness, and the operation
   * ID. Each read takes the first state, but the last state stays, so
   * `['running']` holds every operation in progress. A read that finds the
   * list empty ends the operation. The list is empty by default, so each
   * change ends at once and each operation at its first read.
   */
  states: FakeOperationProgress[] = []
  private readonly machineIds = new Map<string, string>()
  private readonly ends = new Map<string, () => void>()

  /** Starts an operation, which moves the machine to its end state. */
  begin(
    machine: FakeMachine,
    transitional: FakeMachineState,
    end: () => void,
  ): string {
    const id = `op_${this.machineIds.size + 1}`
    this.machineIds.set(id, machine.id)
    if (this.states.length === 0) {
      end()
      return id
    }
    machine.state = transitional
    machine.ready = false
    machine.operationId = id
    this.ends.set(id, () => {
      machine.operationId = null
      end()
    })
    return id
  }

  /** Reads an operation, or null for an unknown ID. */
  read(id: string): FakeOperationRead | null {
    const machineId = this.machineIds.get(id)
    if (machineId === undefined) return null
    const end = this.ends.get(id)
    if (!end) return { machineId, progress: null }
    const progress =
      this.states.length > 1 ? this.states.shift() : this.states[0]
    if (progress !== undefined) return { machineId, progress }
    this.ends.delete(id)
    end()
    return { machineId, progress: null }
  }
}
