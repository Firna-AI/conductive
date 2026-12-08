import { mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { parseCliArguments, requiredValue } from './cli-args.ts'
import { gitDiff, parseUnifiedDiff, readDiffFile } from './diff.ts'
import {
  isMutationSource,
  projectDiffPath,
  rootProject,
  sdkHelperProject,
} from './projects.ts'

function main(): void {
  const arguments_ = parseCliArguments(process.argv.slice(2))
  const language = requiredValue(arguments_, 'language')
  const base = requiredValue(arguments_, 'base')
  const head = arguments_.values.get('head') ?? 'HEAD'
  const outputDirectory = resolve(
    arguments_.values.get('out') ?? `.context/mutation-report/${language}`,
  )
  const diff = arguments_.values.get('diff-file')
    ? readDiffFile(arguments_.values.get('diff-file') ?? '')
    : gitDiff(base, head)
  const files = parseUnifiedDiff(diff)
  const changed =
    language === 'rust'
      ? files.some(
          (file) => file.path.endsWith('.rs') && file.changedLines.length > 0,
        )
      : files.some((file) =>
          [rootProject(process.cwd()), sdkHelperProject(process.cwd())].some(
            (project) => {
              const path = projectDiffPath(file.path, project)
              return (
                path !== undefined &&
                isMutationSource(path, project) &&
                file.changedLines.length > 0
              )
            },
          ),
        )
  mkdirSync(outputDirectory, { recursive: true })
  writeFileSync(
    join(outputDirectory, 'scope.json'),
    `${JSON.stringify({ language, base, head, changed }, null, 2)}\n`,
  )
  process.stdout.write(`${changed}\n`)
}

try {
  main()
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error))
  process.exitCode = 1
}
