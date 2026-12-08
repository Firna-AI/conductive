import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

export interface DiffFile {
  path: string
  changedLines: number[]
}

export interface LineRange {
  path: string
  startLine: number
  endLine: number
}

function pathFromMarker(value: string): string | undefined {
  const marker = value.trim()
  if (marker === '/dev/null') return undefined
  if (marker.startsWith('a/') || marker.startsWith('b/')) {
    return marker.slice(2)
  }
  return marker
}

function parseHunkStart(value: string): number | undefined {
  const match = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(value)
  return match ? Number(match[1]) : undefined
}

export function parseUnifiedDiff(text: string): DiffFile[] {
  const linesByPath = new Map<string, Set<number>>()
  let currentPath: string | undefined
  let newLine = 0

  for (const line of text.split('\n')) {
    if (line.startsWith('diff --git ')) {
      currentPath = undefined
      newLine = 0
      continue
    }
    if (line.startsWith('+++ ')) {
      currentPath = pathFromMarker(line.slice(4))
      continue
    }
    if (line.startsWith('@@ ')) {
      newLine = parseHunkStart(line) ?? 0
      continue
    }
    if (newLine === 0 || currentPath === undefined) continue

    if (line.startsWith('+') && !line.startsWith('+++')) {
      const changed = linesByPath.get(currentPath) ?? new Set<number>()
      changed.add(newLine)
      linesByPath.set(currentPath, changed)
      newLine += 1
    } else if (line.startsWith(' ')) {
      newLine += 1
    }
  }

  return [...linesByPath.entries()]
    .map(([path, lines]) => ({
      path,
      changedLines: [...lines].sort((a, b) => a - b),
    }))
    .sort((a, b) => a.path.localeCompare(b.path))
}

export function buildLineRanges(files: DiffFile[]): LineRange[] {
  const ranges: LineRange[] = []
  for (const file of files) {
    if (file.changedLines.length === 0) continue
    let start = file.changedLines[0]
    let previous = start
    for (const line of file.changedLines.slice(1)) {
      if (line === previous + 1) {
        previous = line
        continue
      }
      ranges.push({ path: file.path, startLine: start, endLine: previous })
      start = line
      previous = line
    }
    ranges.push({ path: file.path, startLine: start, endLine: previous })
  }
  return ranges
}

export function formatMutationRanges(files: DiffFile[]): string[] {
  return buildLineRanges(files).map(
    ({ path, startLine, endLine }) => `${path}:${startLine}-${endLine}`,
  )
}

export function readDiffFile(path: string): string {
  return readFileSync(path, 'utf8')
}

export function gitDiff(
  base: string,
  head = 'HEAD',
  paths?: readonly string[],
): string {
  const arguments_ = ['diff', '--no-color', '--unified=0', `${base}...${head}`]
  if (paths && paths.length > 0) arguments_.push('--', ...paths)
  return execFileSync('git', arguments_, {
    encoding: 'utf8',
    maxBuffer: 128 * 1024 * 1024,
  })
}

export function filterDiffSections(
  text: string,
  pathPredicate: (path: string) => boolean,
): string {
  const sections = text.split(/(?=^diff --git )/m)
  return sections
    .filter((section) => {
      const marker = /^\+\+\+ (.+)$/m.exec(section)
      const path = marker ? pathFromMarker(marker[1]) : undefined
      return path !== undefined && pathPredicate(path)
    })
    .join('')
}
