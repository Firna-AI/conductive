import { expect, it } from 'vitest'

import {
  fakeSkillsGitHub,
  setupSkillsLookupTests,
  SKILLS_LOOKUP_PATH,
  SKILLS_SETTINGS_PATH,
} from './skills-test-support'

const fixtureForTest = setupSkillsLookupTests()
const defaultFile = {
  path: 'global/AGENTS.md',
  type: 'blob',
  mode: '100644',
  size: 40_000,
}

it.each([
  {
    scenario: 'finds the default file with no saved path',
    saved: '',
    entry: defaultFile,
    rules: { hasDefaultRulesFile: true },
  },
  {
    scenario: 'reports the size of a saved file',
    saved: 'global/AGENTS.md',
    entry: defaultFile,
    rules: {
      hasDefaultRulesFile: true,
      rulesFile: { path: 'global/AGENTS.md', kind: 'file', sizeBytes: 40_000 },
    },
  },
  {
    scenario: 'finds a link without reporting its size',
    saved: 'global/AGENTS.md',
    entry: { ...defaultFile, mode: '120000', size: 16 },
    rules: {
      hasDefaultRulesFile: true,
      rulesFile: { path: 'global/AGENTS.md', kind: 'link' },
    },
  },
  {
    scenario: 'treats a directory at the saved path as missing',
    saved: 'global/AGENTS.md',
    entry: { path: 'global/AGENTS.md', type: 'tree', mode: '040000' },
    rules: {
      hasDefaultRulesFile: false,
      rulesFile: { path: 'global/AGENTS.md', kind: 'missing' },
    },
  },
  {
    scenario: 'reports a missing path and suggests no root file',
    saved: 'global/AGENT.md',
    entry: { ...defaultFile, path: 'AGENTS.md' },
    rules: {
      hasDefaultRulesFile: false,
      rulesFile: { path: 'global/AGENT.md', kind: 'missing' },
    },
  },
  {
    scenario: 'omits rules data even when a cut tree holds the file',
    saved: 'global/AGENTS.md',
    entry: defaultFile,
    truncated: true,
    rules: {},
  },
])('$scenario', async ({ saved, entry, truncated = false, rules }) => {
  const fixture = fixtureForTest()
  const settings = await fixture.request(SKILLS_SETTINGS_PATH, {
    method: 'PATCH',
    body: JSON.stringify({ skillsRulesFile: saved }),
  })
  expect(settings.status).toBe(200)
  fakeSkillsGitHub(fixture, {
    tree: {
      truncated,
      tree: [{ path: 'skills/example/SKILL.md', type: 'blob' }, entry],
    },
  })
  const lookup = await fixture.request(SKILLS_LOOKUP_PATH)
  expect(lookup.status).toBe(200)
  expect(await lookup.json()).toEqual({
    repository: 'owner/skills',
    skills: ['example'],
    notice: truncated ? 'incomplete' : null,
    clashes: [],
    ...rules,
  })
  expect(fixture.github.requests).toHaveLength(2)
})
