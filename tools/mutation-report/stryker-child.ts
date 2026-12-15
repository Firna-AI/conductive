import { Stryker } from '@stryker-mutator/core'

// StrykerJS reads the options file itself, with the reader of its command
// line, and checks each option. So no code between the file and StrykerJS
// names an option.
async function main(): Promise<void> {
  const configPath = process.argv[2]
  if (!configPath) throw new Error('Missing Stryker config path')
  await new Stryker({ configFile: configPath }).runMutationTest()
}

if (import.meta.main) {
  try {
    await main()
  } catch (error) {
    console.error(
      error instanceof Error ? (error.stack ?? error.message) : String(error),
    )
    process.exitCode = 1
  }
}
