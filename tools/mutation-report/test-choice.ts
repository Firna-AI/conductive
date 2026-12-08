import ts from 'typescript'
import { isAbsolute, join, relative } from 'node:path'
import { readFileSync } from 'node:fs'
import {
  allSourceFiles,
  nearestFolderDistance,
  sourceFiles,
  sourceText,
  WORKER_RUNTIME_ENTRIES,
  type MutationProject,
} from './projects.ts'

export interface TestChoice {
  selected: string[]
  relatedCount: number
}

export type ImportGraph = ReadonlyMap<string, readonly string[]>

interface ModuleGraphInput {
  files: readonly string[]
  read: (path: string) => string
  resolve: (specifier: string, containingFile: string) => string | undefined
}

function buildModuleGraph(input: ModuleGraphInput): ImportGraph {
  const graph = new Map<string, string[]>()
  for (const file of input.files) {
    const source = ts.preProcessFile(input.read(file), true, true)
    const imports: string[] = []
    for (const imported of source.importedFiles) {
      const resolved = input.resolve(imported.fileName, file)
      if (resolved) imports.push(resolved)
    }
    graph.set(file, imports)
  }
  return graph
}

function reverseModuleGraph(graph: ImportGraph): ImportGraph {
  const reverse = new Map<string, Set<string>>()
  for (const [file, importedFiles] of graph) {
    for (const imported of importedFiles) {
      const importers = reverse.get(imported) ?? new Set<string>()
      importers.add(file)
      reverse.set(imported, importers)
    }
  }
  return new Map(
    [...reverse.entries()].map(([path, importers]) => [path, [...importers]]),
  )
}

function resolveModule(
  project: MutationProject,
  specifier: string,
  containingFile: string,
): string | undefined {
  const absoluteContaining = join(project.workingDirectory, containingFile)
  const options: ts.CompilerOptions = {
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    module: ts.ModuleKind.ESNext,
    allowImportingTsExtensions: true,
    baseUrl: project.workingDirectory,
  }
  const host: ts.ModuleResolutionHost = {
    fileExists: (path) => {
      try {
        return Boolean(readFileSync(path))
      } catch {
        return false
      }
    },
    readFile: (path) => {
      try {
        return readFileSync(path, 'utf8')
      } catch {
        return undefined
      }
    },
  }
  const result = ts.resolveModuleName(
    specifier,
    absoluteContaining,
    options,
    host,
  ).resolvedModule
  if (!result || !result.resolvedFileName.match(/\.(ts|tsx)$/)) return undefined
  return toProjectPath(project, result.resolvedFileName)
}

function toProjectPath(project: MutationProject, path: string): string {
  const value = isAbsolute(path)
    ? relative(project.workingDirectory, path)
    : path
  return value.split('\\').join('/')
}

function choiceDistance(
  testFile: string,
  changedFiles: readonly string[],
): number {
  return Math.min(
    ...changedFiles.map((changed) => nearestFolderDistance(testFile, changed)),
  )
}

function sortedImporters(
  importers: readonly string[],
  changedFiles: readonly string[],
): string[] {
  return [...importers].sort((first, second) => {
    const distance =
      choiceDistance(first, changedFiles) - choiceDistance(second, changedFiles)
    return distance === 0 ? first.localeCompare(second) : distance
  })
}

export function chooseRelatedTests(
  changedFiles: readonly string[],
  testFiles: readonly string[],
  imports: ImportGraph,
  limit = 40,
): TestChoice {
  const tests = new Set(testFiles)
  const visited = new Set<string>(changedFiles)
  let frontier = [...changedFiles]
  const related: string[] = []

  while (frontier.length > 0) {
    const next = new Set<string>()
    for (const file of frontier) {
      for (const importer of sortedImporters(
        imports.get(file) ?? [],
        changedFiles,
      )) {
        if (visited.has(importer)) continue
        visited.add(importer)
        next.add(importer)
        if (tests.has(importer)) related.push(importer)
      }
    }
    frontier = sortedImporters([...next], changedFiles)
  }

  return { selected: related.slice(0, limit), relatedCount: related.length }
}

export function chooseProjectTests(
  project: MutationProject,
  changedFiles: readonly string[],
  limit = 40,
): TestChoice {
  const files = sourceFiles(project)
  const graph = reverseModuleGraph(
    buildModuleGraph({
      files: [...new Set([...files, ...project.testFiles])],
      read: (path) => sourceText(project, path),
      resolve: (specifier, containingFile) =>
        resolveModule(project, specifier, containingFile),
    }),
  )
  return chooseRelatedTests(changedFiles, project.testFiles, graph, limit)
}

export function workerRuntimeFiles(
  project: MutationProject,
): ReadonlySet<string> {
  if (project.name !== 'root') return new Set()
  const files = allSourceFiles(project)
  const entries = files.filter((file) => {
    const base = file.split('/').pop() ?? ''
    return (
      WORKER_RUNTIME_ENTRIES.some((entry) => entry === file) ||
      (file.startsWith('worker/') &&
        base.endsWith('.ts') &&
        (base.includes('entry') ||
          base.includes('test-worker') ||
          base.includes('storage-worker')))
    )
  })
  const graph = buildModuleGraph({
    files,
    read: (path) => sourceText(project, path),
    resolve: (specifier, containingFile) =>
      resolveModule(project, specifier, containingFile),
  })
  const visited = new Set<string>()
  let frontier = entries
  while (frontier.length > 0) {
    const next: string[] = []
    for (const file of frontier) {
      if (visited.has(file)) continue
      visited.add(file)
      next.push(...(graph.get(file) ?? []))
    }
    frontier = next
  }
  return visited
}
