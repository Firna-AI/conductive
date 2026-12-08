import { isRecord, parseMutant, type ParsedMutant } from './result.ts'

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
