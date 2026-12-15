import { readFileSync } from 'node:fs'
import { isAbsolute, join, relative } from 'node:path'
import ts from 'typescript'
import { sourceText, type MutationProject } from './projects.ts'

/** The files that each file imports, or the files that import it. */
export type ImportGraph = ReadonlyMap<string, readonly string[]>

function toProjectPath(project: MutationProject, path: string): string {
  const value = isAbsolute(path)
    ? relative(project.workingDirectory, path)
    : path
  return value.split('\\').join('/')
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

/**
 * The files that each of these files imports, as the module resolution of
 * TypeScript finds them. Paths are from the folder of the project.
 */
export function projectModuleGraph(
  project: MutationProject,
  files: readonly string[],
): ImportGraph {
  const graph = new Map<string, string[]>()
  for (const file of files) {
    const source = ts.preProcessFile(sourceText(project, file), true, true)
    const imports: string[] = []
    for (const imported of source.importedFiles) {
      const resolved = resolveModule(project, imported.fileName, file)
      if (resolved) imports.push(resolved)
    }
    graph.set(file, imports)
  }
  return graph
}

/** The files that import each file. */
export function reverseModuleGraph(graph: ImportGraph): ImportGraph {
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
