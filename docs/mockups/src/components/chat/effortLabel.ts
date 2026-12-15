import { effortLabels } from '../../../../../src/shared/agents'
import type { EffortKey } from '../../fixtures/agents'

/**
 * The word of an effort, such as "High". A model that the operator does
 * not list runs at its own default effort, which shows as "Default". It
 * never shows as "None", because None means thinking off (OpenCode
 * decision 4).
 */
export function effortLabel(effort: EffortKey): string {
  return effort === 'default' ? 'Default' : effortLabels[effort]
}
