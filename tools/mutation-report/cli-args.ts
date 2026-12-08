export interface CliArguments {
  values: ReadonlyMap<string, string>
  flags: ReadonlySet<string>
}

export function parseCliArguments(argv: readonly string[]): CliArguments {
  const values = new Map<string, string>()
  const flags = new Set<string>()
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index]
    if (!argument.startsWith('--')) continue
    const name = argument.slice(2)
    const next = argv[index + 1]
    if (next && !next.startsWith('--')) {
      values.set(name, next)
      index += 1
    } else {
      flags.add(name)
    }
  }
  return { values, flags }
}

export function requiredValue(arguments_: CliArguments, name: string): string {
  const value = arguments_.values.get(name)
  if (!value) throw new Error(`Missing --${name}`)
  return value
}

export function optionalNumber(
  arguments_: CliArguments,
  name: string,
  fallback: number,
): number {
  const value = arguments_.values.get(name)
  if (value === undefined) return fallback
  const number = Number(value)
  if (!Number.isFinite(number) || number <= 0)
    throw new Error(`Invalid --${name}`)
  return number
}
