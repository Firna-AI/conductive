import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'

export interface MutationProject {
  name: 'root' | 'sdk-helper'
  workingDirectory: string
  sourceRoots: string[]
  testFiles: string[]
  vitestConfig: string
}

// Native Worker tests bundle these entries and run them in Miniflare, where
// StrykerJS cannot switch mutants inside the bundled runtime.
export const WORKER_RUNTIME_ENTRIES = [
  'worker/index.ts',
  'worker/workspace.ts',
  'worker/test-support/native-workspace-entry.ts',
] as const

const TEST_SUFFIX = /\.test\.(ts|tsx)$/
const EXCLUDED_PATH = /(?:^|\/)(?:dev|test-support|generated)(?:\/|$)/

function toPosix(value: string): string {
  return value.split(sep).join('/')
}

function walk(directory: string): string[] {
  if (!existsSync(directory)) return []
  const files: string[] = []
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) files.push(...walk(path))
    else if (entry.isFile()) files.push(path)
  }
  return files
}

function includedTest(path: string): boolean {
  return TEST_SUFFIX.test(path) && !EXCLUDED_PATH.test(path)
}

export function rootProject(repositoryRoot: string): MutationProject {
  const sourceRoots = [
    'src',
    'worker',
    'tools',
    'desktop/src',
    'desktop/renderer',
    'desktop/scripts',
  ]
  const testFiles = sourceRoots
    .flatMap((root) => walk(join(repositoryRoot, root)))
    .filter((path) => includedTest(toPosix(relative(repositoryRoot, path))))
    .map((path) => toPosix(relative(repositoryRoot, path)))
    .sort()
  return {
    name: 'root',
    workingDirectory: repositoryRoot,
    sourceRoots,
    testFiles,
    vitestConfig: 'vitest.config.ts',
  }
}

export function sdkHelperProject(repositoryRoot: string): MutationProject {
  const workingDirectory = join(repositoryRoot, 'runner/sdk-helper')
  const testFiles = walk(join(workingDirectory, 'src'))
    .map((path) => toPosix(relative(workingDirectory, path)))
    .filter(includedTest)
    .sort()
  return {
    name: 'sdk-helper',
    workingDirectory,
    sourceRoots: ['src'],
    testFiles,
    vitestConfig: 'vitest.config.ts',
  }
}

/** The two Vitest projects of a TypeScript run, in the order that it runs them. */
export function mutationProjects(repositoryRoot: string): MutationProject[] {
  return [rootProject(repositoryRoot), sdkHelperProject(repositoryRoot)]
}

export function isMutationSource(
  path: string,
  project: MutationProject,
): boolean {
  const normalized = toPosix(path)
  if (!/\.(ts|tsx)$/.test(normalized)) return false
  if (/\.test\.(ts|tsx)$/.test(normalized)) return false
  if (normalized.endsWith('.test-support.ts') || normalized.endsWith('.d.ts'))
    return false
  if (EXCLUDED_PATH.test(normalized)) return false
  if (normalized.endsWith('tools/mutation-report/stryker-reporter.ts'))
    return false
  if (project.name === 'sdk-helper') return normalized.startsWith('src/')
  return project.sourceRoots.some((root) => normalized.startsWith(`${root}/`))
}

export function projectDiffPath(
  path: string,
  project: MutationProject,
): string | undefined {
  if (project.name === 'root') return path
  const prefix = 'runner/sdk-helper/'
  return path.startsWith(prefix) ? path.slice(prefix.length) : undefined
}

/**
 * Gives a StrykerJS file name, absolute or relative to the project folder,
 * as a path from the repository root. Report links and annotations need it.
 */
export function repositoryPath(
  file: string,
  project: MutationProject,
  repositoryRoot: string,
): string {
  return toPosix(
    relative(repositoryRoot, resolve(project.workingDirectory, file)),
  )
}

export function sourceFiles(project: MutationProject): string[] {
  return project.sourceRoots
    .flatMap((root) => walk(join(project.workingDirectory, root)))
    .map((path) => toPosix(relative(project.workingDirectory, path)))
    .filter((path) => /\.(ts|tsx)$/.test(path))
    .filter((path) => !path.endsWith('.d.ts'))
    .filter((path) => !EXCLUDED_PATH.test(path))
    .sort()
}

export function allSourceFiles(project: MutationProject): string[] {
  return project.sourceRoots
    .flatMap((root) => walk(join(project.workingDirectory, root)))
    .map((path) => toPosix(relative(project.workingDirectory, path)))
    .filter((path) => /\.(ts|tsx)$/.test(path))
    .filter((path) => !path.endsWith('.d.ts'))
    .sort()
}

export function sourceText(project: MutationProject, path: string): string {
  return readFileSync(join(project.workingDirectory, path), 'utf8')
}

export function nearestFolderDistance(first: string, second: string): number {
  const firstParts = toPosix(dirname(first)).split('/').filter(Boolean)
  const secondParts = toPosix(dirname(second)).split('/').filter(Boolean)
  let common = 0
  while (common < firstParts.length && common < secondParts.length) {
    if (firstParts[common] !== secondParts[common]) break
    common += 1
  }
  return firstParts.length + secondParts.length - common * 2
}
