import {
  projectModuleGraph,
  reverseModuleGraph,
  type ImportGraph,
} from './import-graph.ts'
import {
  allSourceFiles,
  nearestFolderDistance,
  sourceFiles,
  WORKER_RUNTIME_ENTRIES,
  type MutationProject,
} from './projects.ts'

export interface TestChoice {
  selected: string[]
  relatedCount: number
}

/** The most test files that the run of one project uses. */
const TEST_LIMIT = 40

/** The related tests of one changed file. */
interface FileTests {
  path: string
  /** Fewest import steps first, then the nearest folder, then the name. */
  tests: string[]
  /** The tests with the fewest import steps. */
  nearest: ReadonlySet<string>
}

function byName(first: string, second: string): number {
  return first < second ? -1 : first > second ? 1 : 0
}

/** Follows the importers back from one changed file to its tests. */
function fileTests(
  path: string,
  testFiles: ReadonlySet<string>,
  imports: ImportGraph,
): FileTests {
  const found: { test: string; steps: number }[] = []
  const visited = new Set([path])
  let frontier = [path]
  for (let steps = 1; frontier.length > 0; steps += 1) {
    const next: string[] = []
    for (const file of frontier) {
      for (const importer of imports.get(file) ?? []) {
        if (visited.has(importer)) continue
        visited.add(importer)
        next.push(importer)
        if (testFiles.has(importer)) found.push({ test: importer, steps })
      }
    }
    frontier = next
  }
  found.sort(
    (first, second) =>
      first.steps - second.steps ||
      nearestFolderDistance(first.test, path) -
        nearestFolderDistance(second.test, path) ||
      byName(first.test, second.test),
  )
  const fewest = found[0]?.steps
  return {
    path,
    tests: found.map((item) => item.test),
    nearest: new Set(
      found.filter((item) => item.steps === fewest).map((item) => item.test),
    ),
  }
}

/**
 * The test that is a nearest test of the most of these files. A tie goes to
 * the test in the nearest folder to a file that it serves, then to the name.
 */
function widestNearestTest(files: readonly FileTests[]): string | undefined {
  const covers = new Map<string, { files: number; distance: number }>()
  for (const file of files) {
    for (const test of file.nearest) {
      const cover = covers.get(test) ?? { files: 0, distance: Infinity }
      covers.set(test, {
        files: cover.files + 1,
        distance: Math.min(
          cover.distance,
          nearestFolderDistance(test, file.path),
        ),
      })
    }
  }
  const [best] = [...covers].sort(
    ([firstTest, first], [secondTest, second]) =>
      second.files - first.files ||
      first.distance - second.distance ||
      byName(firstTest, secondTest),
  )
  return best?.[0]
}

/**
 * First each changed file gets one of its nearest tests. Each step takes
 * the test that is a nearest test of the most files that still have none.
 */
function chooseNearest(
  files: readonly FileTests[],
  chosen: Set<string>,
  limit: number,
): void {
  let waiting = files
  while (chosen.size < limit) {
    const test = widestNearestTest(waiting)
    if (test === undefined) return
    chosen.add(test)
    waiting = waiting.filter((file) => !file.nearest.has(test))
  }
}

/** The tests of the list that are not chosen yet, at the time of each read. */
function* notChosen(
  tests: readonly string[],
  chosen: ReadonlySet<string>,
): Generator<string, void> {
  for (const test of tests) {
    if (!chosen.has(test)) yield test
  }
}

/** Then each changed file takes its next nearest test in turn. */
function chooseInTurn(
  files: readonly FileTests[],
  chosen: Set<string>,
  limit: number,
): void {
  let turns = files.map((file) => notChosen(file.tests, chosen))
  while (turns.length > 0 && chosen.size < limit) {
    const next: Generator<string, void>[] = []
    for (const turn of turns) {
      if (chosen.size >= limit) return
      const test = turn.next()
      if (test.done) continue
      chosen.add(test.value)
      next.push(turn)
    }
    turns = next
  }
}

/**
 * Chooses at most `limit` of the tests that import the changed files,
 * directly or through other files, so that each changed file gets one of
 * its nearest tests before any file gets a second test.
 */
export function chooseRelatedTests(
  changedFiles: readonly string[],
  testFiles: readonly string[],
  imports: ImportGraph,
  limit = TEST_LIMIT,
): TestChoice {
  const tests = new Set(testFiles)
  const files = changedFiles.map((path) => fileTests(path, tests, imports))
  const chosen = new Set<string>()
  chooseNearest(files, chosen, limit)
  chooseInTurn(files, chosen, limit)
  const related = new Set(files.flatMap((file) => file.tests))
  return { selected: [...chosen], relatedCount: related.size }
}

export function chooseProjectTests(
  project: MutationProject,
  changedFiles: readonly string[],
  limit = TEST_LIMIT,
): TestChoice {
  const files = [...new Set([...sourceFiles(project), ...project.testFiles])]
  const graph = reverseModuleGraph(projectModuleGraph(project, files))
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
  const graph = projectModuleGraph(project, files)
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
