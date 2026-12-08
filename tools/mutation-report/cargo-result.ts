import { parseMutant, type ParsedMutant } from './result.ts'
import { isRecord } from './shared.ts'

/**
 * The cargo-mutants name of a mutant without its `path:line:column: `
 * start, such as `replace parse -> bool with true`. A name without that
 * start gives no description, and the report shows the genre.
 */
function cargoDescription(name: unknown): string | undefined {
  if (typeof name !== 'string') return undefined
  return /^.+?:\d+:\d+: (.+)$/s.exec(name)?.[1]
}

function mapCargoMutant(
  value: unknown,
  statusOverride?: unknown,
): ParsedMutant | undefined {
  if (!isRecord(value)) return undefined
  const location = isRecord(value.span)
    ? { start: value.span.start }
    : value.location
  return parseMutant({
    id: value.name ?? value.id,
    file: value.file ?? value.fileName,
    replacement: value.replacement,
    mutator: value.genre ?? value.mutator,
    description: cargoDescription(value.name),
    location,
    status: statusOverride ?? value.summary ?? value.status,
  })
}

function cargoMutants(value: unknown): ParsedMutant[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((item) => {
    const mutant = mapCargoMutant(item)
    return mutant ? [mutant] : []
  })
}

function outcomeMutants(value: unknown): ParsedMutant[] {
  if (!isRecord(value) || !Array.isArray(value.outcomes)) return []
  return value.outcomes.flatMap((outcome) => {
    if (
      !isRecord(outcome) ||
      outcome.scenario === 'Baseline' ||
      !isRecord(outcome.scenario)
    )
      return []
    const mutant = mapCargoMutant(outcome.scenario.Mutant, outcome.summary)
    return mutant ? [mutant] : []
  })
}

export function parseCargoOutputs(
  mutantsValue: unknown,
  outcomesValue: unknown,
): { all: ParsedMutant[]; tested: ParsedMutant[] } {
  return {
    all: cargoMutants(mutantsValue),
    tested: outcomeMutants(outcomesValue),
  }
}
