import type { MutationRun } from './types.ts'

// GitHub reads a workflow command as `::name key=value,key=value::message`.
// So the message escapes `%`, CR, and LF, and each property value also
// escapes `:` and `,`, as the workflow commands documentation says.

function escapeData(value: string): string {
  return value
    .replaceAll('%', '%25')
    .replaceAll('\r', '%0D')
    .replaceAll('\n', '%0A')
}

function escapeProperty(value: string): string {
  return escapeData(value).replaceAll(':', '%3A').replaceAll(',', '%2C')
}

/** A GitHub warning annotation at each missed TypeScript mutant. */
export function typescriptWarnings(run: MutationRun): string[] {
  return (run.typescript?.missed ?? []).map(
    (entry) =>
      `::warning file=${escapeProperty(entry.file)},line=${entry.line}::${escapeData(`Missed mutation ${entry.mutator}`)}`,
  )
}
