import type { ProviderAllocationMode } from '../provider'
import type { InstaboxControl } from './control'

export interface InstaboxContext {
  readonly db: D1Database
  readonly accountId: string
  readonly encryptionKey: string
  readonly baseSnapshotId: string
  readonly allocationMode: ProviderAllocationMode
  readonly control: InstaboxControl
}
