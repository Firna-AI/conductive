import { expect, it } from 'vitest'

import {
  parseSettings,
  parseSkillsLookup,
} from '../../members/api/parseSettings'
import { readSettings, readSkillsLookup } from './read-settings'

it('reads named repository trust and treats older settings replies as untrusted in both clients', () => {
  const settings = {
    installScript: '',
    startupScript: '',
    skillsRepository: 'Owner/Skills',
    envVars: [],
    updatedAt: 1,
  }
  for (const read of [readSettings, parseSettings]) {
    expect(read({ settings })).toMatchObject({
      skillsRepository: 'Owner/Skills',
      trustedSkillsRepository: '',
    })
    expect(
      read({
        settings: { ...settings, trustedSkillsRepository: 'owner/skills' },
      }),
    ).toMatchObject({ trustedSkillsRepository: 'owner/skills' })
  }
})

it('reads the rules path and keeps older settings replies readable in both clients', () => {
  const settings = {
    installScript: '',
    startupScript: '',
    skillsRepository: 'Owner/Skills',
    envVars: [],
    updatedAt: 1,
  }
  for (const read of [readSettings, parseSettings]) {
    expect(read({ settings })).not.toHaveProperty('skillsRulesFile')
    expect(
      read({ settings: { ...settings, skillsRulesFile: 'global/AGENTS.md' } }),
    ).toHaveProperty('skillsRulesFile', 'global/AGENTS.md')
  }
})

it('reads the rules lookup and keeps older lookup replies readable in both clients', () => {
  const lookup = {
    repository: 'owner/skills',
    skills: ['example'],
    notice: null,
    clashes: [],
  }
  for (const read of [readSkillsLookup, parseSkillsLookup]) {
    expect(read(lookup)).toEqual(lookup)
    for (const rulesFile of [
      { path: 'global/AGENTS.md', kind: 'file', sizeBytes: 40_000 },
      { path: 'global/AGENTS.md', kind: 'link' },
      { path: 'global/AGENTS.md', kind: 'missing' },
    ]) {
      const withRules = { ...lookup, hasDefaultRulesFile: true, rulesFile }
      expect(read(withRules)).toEqual(withRules)
    }
  }
})
