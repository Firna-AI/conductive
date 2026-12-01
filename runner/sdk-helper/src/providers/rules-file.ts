import { isUtf8 } from 'node:buffer'
import { constants } from 'node:fs'
import {
  lstat,
  mkdtemp,
  open,
  realpath,
  rename,
  rm,
  writeFile,
} from 'node:fs/promises'
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'

import type { ProviderOptions } from './types'

const SIZE_WARNING_BYTES = 32 * 1024
const MAX_RULES_DEPTH = 5
const IMPORT_CANDIDATE = /(?<![\p{L}\p{Nd}])@/gu

type RulesText = { path: string; text: string; bytes: number }
type RulesPath = { path: string } | 'outside' | 'unreadable'
type Warn = ProviderOptions['warn']

function inside(root: string, path: string): boolean {
  const local = relative(root, path)
  return local !== '..' && !local.startsWith(`..${sep}`) && !isAbsolute(local)
}

async function readText(path: string): Promise<RulesText | null> {
  const file = await open(path, constants.O_RDONLY | constants.O_NONBLOCK)
  try {
    if (!(await file.stat()).isFile()) return null
    const buffer = await file.readFile()
    return isUtf8(buffer)
      ? { path, text: buffer.toString('utf8'), bytes: buffer.length }
      : null
  } finally {
    await file.close()
  }
}

async function resolveCopyFile(
  root: string,
  folder: string,
  path: string,
): Promise<RulesPath> {
  if (
    isAbsolute(path) ||
    path.startsWith('~/') ||
    !inside(root, resolve(folder, path))
  )
    return 'outside'
  try {
    const target = await realpath(`${folder}${sep}${path}`)
    return inside(root, target) ? { path: target } : 'outside'
  } catch {
    return 'unreadable'
  }
}

async function expandImports(
  root: string,
  file: RulesText,
  stack: readonly string[],
  warn: Warn,
): Promise<string> {
  const { text } = file
  const token = /\S*/uy
  const parts: string[] = []
  let copied = 0
  const folder = dirname(file.path)
  for (const { index } of text.matchAll(IMPORT_CANDIDATE)) {
    if (index < copied) continue
    token.lastIndex = index + 1
    const path = token.exec(text)?.[0]
    if (!path) continue
    const target = await resolveCopyFile(root, folder, path)
    if (target === 'outside')
      warn('An import of the org rules file leaves the skills copy.')
    if (
      typeof target === 'string' ||
      stack.length >= MAX_RULES_DEPTH ||
      stack.includes(target.path)
    )
      continue
    const imported = await readText(target.path).catch(() => null)
    if (!imported) continue
    parts.push(
      text.slice(copied, index),
      await expandImports(root, imported, [...stack, imported.path], warn),
    )
    copied = index + 1 + path.length
  }
  parts.push(text.slice(copied))
  return parts.join('')
}

function escapeImports(text: string): string {
  // An even number of backslashes can leave an import live in Markdown.
  return text.replace(IMPORT_CANDIDATE, (at: string, index: number) => {
    let start = index
    while (text[start - 1] === '\\') start--
    return (index - start) % 2 === 0 ? `\\${at}` : at
  })
}

export async function readOrgRules({
  orgSkills,
  warn,
}: Pick<ProviderOptions, 'orgSkills' | 'warn'>): Promise<string | null> {
  if (!orgSkills?.directory || !orgSkills.rulesFile) return null
  try {
    const root = await realpath(orgSkills.directory)
    const target = await resolveCopyFile(root, root, orgSkills.rulesFile)
    if (target === 'outside') {
      warn('The org rules file path leaves the skills copy.')
      return null
    }
    const file = target === 'unreadable' ? null : await readText(target.path)
    if (file) {
      if (file.bytes > SIZE_WARNING_BYTES)
        warn('The org rules file exceeds 32 KiB. It will load in full.')
      return escapeImports(await expandImports(root, file, [file.path], warn))
    }
  } catch {
    // The copy and rules text are optional for a turn.
  }
  warn('The org rules file could not be read from the skills copy.')
  return null
}

export async function readHomeRules(
  path: string,
  agent: 'Claude' | 'Codex',
  warn: Warn,
): Promise<{ exists: boolean; text: string | null }> {
  const info = await lstat(path).catch(() => null)
  if (!info?.isFile() && !info?.isSymbolicLink())
    return { exists: false, text: null }
  try {
    const file = await readText(path)
    return { exists: true, text: file?.text ?? null }
  } catch (error) {
    if (
      info.isSymbolicLink() &&
      error instanceof Error &&
      'code' in error &&
      (error.code === 'ENOENT' || error.code === 'ENOTDIR')
    ) {
      warn(`The ${agent} home rules link points to a missing file.`)
      return { exists: false, text: null }
    }
    return { exists: true, text: null }
  }
}

async function replaceRules(path: string, text: string): Promise<void> {
  const directory = await mkdtemp(join(dirname(path), '.rules-'))
  try {
    const file = join(directory, 'rules.md')
    await writeFile(file, text, { mode: 0o600 })
    await rename(file, path)
  } finally {
    await rm(directory, { recursive: true, force: true }).catch(() => {})
  }
}

export async function writeRulesFile(
  path: string,
  text: string | null,
  agent: 'Claude' | 'Codex',
  warn: Warn,
): Promise<boolean> {
  if (text !== null) {
    try {
      await replaceRules(path, text)
      return true
    } catch {
      warn(
        `The ${agent} rules file could not be written. The turn will continue.`,
      )
    }
  }
  await rm(path, { force: true }).catch(() => {
    warn(
      `The ${agent} rules file could not be removed. The turn will continue.`,
    )
  })
  return false
}
