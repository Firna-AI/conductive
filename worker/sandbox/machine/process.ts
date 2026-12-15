import type { MachineUser } from './file-content'
import type { ResponseBudget } from './budgets'

export type MachineProcessEvent =
  | { kind: 'start'; pid: number }
  | { kind: 'data'; stream: 'stdout' | 'stderr'; bytes: Uint8Array }
  | { kind: 'end'; exitCode: number; exited: boolean }

/** Runs a guest helper and returns its validated process events. */
export interface MachineProcessRunner {
  run(
    source: string,
    config: Record<string, unknown>,
    budget: ResponseBudget,
    timeoutSeconds: number,
    user?: MachineUser,
  ): AsyncGenerator<MachineProcessEvent>
}
