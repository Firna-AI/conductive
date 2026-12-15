import { readdir, realpath, stat } from 'node:fs/promises'
import { join } from 'node:path'

import { codexStorageHome } from './codex-credentials'
import type { ProviderLifetime } from './lifetime'
import { readHomeRules, readOrgRules, writeRulesFile } from './rules-file'
import { prepareSkillView } from './skill-view'
import type { ProviderOptions } from './types'

async function nestedSkills(root: string): Promise<string[]> {
  const paths: string[] = []
  const visited = new Set<string>()
  const walk = async (directory: string): Promise<void> => {
    const target = await realpath(directory)
    if (visited.has(target)) return
    visited.add(target)
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      if (entry.name === '.git') continue
      const path = join(directory, entry.name)
      if (entry.name === 'SKILL.md' && directory !== root) paths.push(path)
      if (
        entry.isDirectory() ||
        (entry.isSymbolicLink() && (await stat(path)).isDirectory())
      )
        await walk(path)
    }
  }
  await walk(root)
  return paths.sort()
}

export async function prepareCodexSkills(
  options: ProviderOptions,
  lifetime: ProviderLifetime,
) {
  try {
    const view = await prepareSkillView(options, 'codex', lifetime)
    if (!view) return { extraRoots: [], args: [], inputs: new Map() }
    const selected = view.skills
    const disabled = (
      await Promise.all(selected.map((skill) => nestedSkills(skill.path)))
    ).flat()
    return {
      extraRoots: selected.map((skill) => skill.path),
      inputs: new Map(
        selected.map((skill) => [
          skill.shownName,
          join(skill.path, 'SKILL.md'),
        ]),
      ),
      args: disabled.length
        ? [
            '-c',
            `skills.config=[${disabled.map((path) => `{path=${JSON.stringify(path)},enabled=false}`).join(',')}]`,
          ]
        : [],
    }
  } catch {
    options.warn(
      'The org skills could not be prepared. The turn will continue.',
    )
    return { extraRoots: [], args: [], inputs: new Map() }
  }
}

export async function prepareCodexRules(
  options: ProviderOptions,
  sessionHome: string,
): Promise<void> {
  const { home, warn } = options
  const storage = codexStorageHome(home)
  const [org, personal, override] = await Promise.all([
    readOrgRules(options),
    readHomeRules(join(home, '.codex', 'AGENTS.md'), 'Codex', warn),
    readHomeRules(join(storage, 'AGENTS.override.md'), 'Codex', warn),
  ])
  const shared = override.exists
    ? override
    : await readHomeRules(join(storage, 'AGENTS.md'), 'Codex', warn)
  if (org !== null && (personal.exists || shared.exists))
    warn('Codex home rules exist alongside the org rules file.')
  const texts = [
    ...new Set(
      [org, personal.text, shared.text].filter((text) => text !== null),
    ),
  ]
  const rules =
    texts.length > 1
      ? texts
          .map(
            (text) =>
              `<!-- ${text === org ? 'Org' : 'Home'} rules file -->\n${text}`,
          )
          .join('\n\n')
      : (texts[0] ?? null)
  await writeRulesFile(join(sessionHome, 'AGENTS.md'), rules, 'Codex', warn)
}
