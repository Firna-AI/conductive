import { readdir, stat } from 'node:fs/promises'
import { dirname, join } from 'node:path'

import type { Settings } from '@anthropic-ai/claude-agent-sdk'

import { isSkillsRepository } from '../../../../src/shared/skill-folders'
import type { OrgSkills } from '../generated/OrgSkills'
import { claudeConfigDirectory } from './environment'
import type { ProviderLifetime } from './lifetime'
import { isTrustedOrgSkills } from './org-skills'
import { readHomeRules, readOrgRules, writeRulesFile } from './rules-file'
import { prepareSkillView } from './skill-view'
import type { ProviderOptions } from './types'

/**
 * The discovery folder of the org skills view, and the name that Claude
 * shows for each of its skills, as the Claude list names it.
 */
export async function prepareClaudeSkills(
  options: ProviderOptions,
  lifetime: ProviderLifetime,
): Promise<{ directory: string | null; names: ReadonlySet<string> }> {
  const view = await prepareSkillView(options, 'claude', lifetime)
  return {
    directory: view?.claudeDirectory ?? null,
    names: new Set(view?.skills.map((skill) => skill.shownName) ?? []),
  }
}

export function claudeSkillSettings(
  skills: OrgSkills | null | undefined,
): Pick<Settings, 'disableSkillShellExecution'> {
  return skills &&
    isSkillsRepository(skills.repository) &&
    !isTrustedOrgSkills(skills)
    ? { disableSkillShellExecution: true }
    : {}
}

async function hasClaudeParentRules(cwd: string): Promise<boolean> {
  for (
    let folder = dirname(cwd);
    folder !== dirname(folder);
    folder = dirname(folder)
  ) {
    for (const path of ['CLAUDE.md', '.claude/CLAUDE.md']) {
      const entry = await stat(join(folder, path)).catch(() => null)
      if (entry?.isFile()) return true
    }
    const entries = await readdir(join(folder, '.claude', 'rules'), {
      recursive: true,
      withFileTypes: true,
    }).catch(() => [])
    if (
      entries.some(
        (entry) =>
          entry.name.endsWith('.md') &&
          (entry.isFile() || entry.isSymbolicLink()),
      )
    )
      return true
  }
  return false
}

export async function prepareClaudeRules(
  options: ProviderOptions,
): Promise<boolean> {
  const org = await readOrgRules(options)
  const home = await readHomeRules(
    join(options.home, '.claude', 'CLAUDE.md'),
    'Claude',
    options.warn,
  )
  if (
    org !== null &&
    (home.exists || (await hasClaudeParentRules(options.cwd)))
  )
    options.warn('Claude home rules exist alongside the org rules file.')
  return writeRulesFile(
    join(claudeConfigDirectory(options.home), 'CLAUDE.md'),
    org === home.text ? null : org,
    'Claude',
    options.warn,
  )
}
