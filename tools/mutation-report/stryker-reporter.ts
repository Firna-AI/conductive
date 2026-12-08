import { appendFileSync, mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import type { MutantResult } from '@stryker-mutator/api/core'
import type {
  MutationTestingPlanReadyEvent,
  Reporter,
} from '@stryker-mutator/api/report'
import { declareClassPlugin, PluginKind } from '@stryker-mutator/api/plugin'

interface PlanRecord {
  type: 'plan'
  mutants: readonly unknown[]
}

interface TestedRecord {
  type: 'tested'
  mutant: Readonly<MutantResult>
}

function eventPath(): string {
  return resolve(
    process.env.MUTATION_REPORT_EVENTS ??
      '.context/mutation-report/stryker-events.jsonl',
  )
}

function append(value: PlanRecord | TestedRecord): void {
  const path = eventPath()
  mkdirSync(dirname(path), { recursive: true })
  appendFileSync(path, `${JSON.stringify(value)}\n`, 'utf8')
}

export class MutationReportReporter implements Reporter {
  onMutationTestingPlanReady(event: MutationTestingPlanReadyEvent): void {
    append({
      type: 'plan',
      mutants: event.mutantPlans.map((plan) => plan.mutant),
    })
  }

  onMutantTested(result: Readonly<MutantResult>): void {
    append({ type: 'tested', mutant: result })
  }
}

export const strykerPlugins = [
  declareClassPlugin(
    PluginKind.Reporter,
    'mutation-report-events',
    MutationReportReporter,
  ),
]
