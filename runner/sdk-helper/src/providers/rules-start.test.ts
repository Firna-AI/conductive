import { mkdir, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'

import { afterEach, beforeEach, expect, it, onTestFinished, vi } from 'vitest'

import { codexTokenFixture } from '../../test-support/codex-token'
import { mockComputerServer } from '../../test-support/computer-mcp'
import { skillProviders } from '../../test-support/skill-providers'
import { createCodexFactory } from './codex'
import { codexStorageHome } from './codex-credentials'
import { claudeConfigDirectory } from './environment'

beforeEach(mockComputerServer)
afterEach(() => vi.restoreAllMocks())

async function rules(path: string): Promise<string | null> {
  try {
    return await readFile(path, 'utf8')
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT')
      return null
    throw error
  }
}

it.each(['claude', 'codex'] as const)(
  'refreshes the expanded org rules before %s starts and removes them without a copy',
  async (agent) => {
    const h = await skillProviders(agent)
    const rulesFile = 'rules.md'
    h.options.orgSkills = {
      repository: 'Owner/Skills',
      directory: h.copy,
      rulesFile,
    }
    await h.write(rulesFile, 'Org rules\n@include.md\n')
    await h.write('include.md', 'First copy')
    const nextCopy = join(h.home, 'copies', 'next', 'org-skills')
    await h.write(rulesFile, 'Org rules\n@include.md\n', nextCopy)
    await h.write('include.md', 'Second copy', nextCopy)
    const path =
      agent === 'claude'
        ? join(claudeConfigDirectory(h.home), 'CLAUDE.md')
        : join(codexStorageHome(h.home), 'AGENTS.md')
    for (const [directory, expected] of [
      [undefined, null],
      [h.copy, 'Org rules\nFirst copy\n'],
      [nextCopy, 'Org rules\nSecond copy\n'],
      [undefined, null],
    ] as const) {
      h.options.orgSkills = { repository: 'Owner/Skills', directory, rulesFile }
      const provider = await h.open()
      onTestFinished(() => provider.close())
      expect(await rules(path)).toBe(expected)
      if (agent === 'claude') {
        const options = h.sdk()?.parameters?.options
        expect(options?.settingSources).toEqual(
          expected === null ? ['project'] : ['user', 'project'],
        )
        expect(options?.settings).toEqual({
          fastMode: false,
          disableSkillShellExecution: true,
          ...(expected === null ? {} : { cleanupPeriodDays: 36500 }),
        })
      }
      await provider.send(h.command)
      await provider.close()
    }
    expect(h.warnings).toEqual([])
  },
)

it('warns about Claude home rules and removes an identical org copy', async () => {
  const h = await skillProviders('claude')
  const rulesFile = 'rules.md'
  h.options.orgSkills = {
    repository: 'Owner/Skills',
    directory: h.copy,
    rulesFile,
  }
  await h.write(rulesFile, 'Org rules')
  const path = join(claudeConfigDirectory(h.home), 'CLAUDE.md')
  const homePath = join(h.home, '.claude', 'CLAUDE.md')
  await h.write('.claude/CLAUDE.md', 'Home rules', h.home)
  const first = await h.open()
  onTestFinished(() => first.close())
  expect(await rules(path)).toBe('Org rules')
  expect(await rules(homePath)).toBe('Home rules')
  await first.close()

  await writeFile(homePath, 'Org rules')
  const second = await h.open()
  onTestFinished(() => second.close())
  expect(await rules(path)).toBeNull()
  expect(await rules(homePath)).toBe('Org rules')
  expect(h.sdk()?.parameters?.options?.settingSources).toEqual(['project'])
  expect(h.warnings).toEqual([
    'Claude home rules exist alongside the org rules file.',
    'Claude home rules exist alongside the org rules file.',
  ])
})

it('joins current Codex home rules after org rules in both active homes', async () => {
  const h = await codexTokenFixture()
  const warnings: string[] = []
  h.options.warn = (warning) => warnings.push(warning)
  const directory = join(h.options.home, 'copy')
  const rulesFile = 'rules.md'
  const homePath = join(h.options.home, '.codex', 'AGENTS.md')
  const configPath = join(codexStorageHome(h.options.home), 'AGENTS.md')
  await mkdir(directory)
  await writeFile(join(directory, rulesFile), 'Org rules')
  await mkdir(dirname(homePath))

  const factory = createCodexFactory(h.start)
  for (const [org, personal, expected] of [
    [
      true,
      'Home rules',
      '<!-- Org rules file -->\nOrg rules\n\n<!-- Home rules file -->\nHome rules',
    ],
    [true, 'Org rules', 'Org rules'],
    [false, 'Updated home rules', 'Updated home rules'],
    [false, null, null],
  ] as const) {
    if (personal === null) await rm(homePath)
    else await writeFile(homePath, personal)
    h.options.orgSkills = org
      ? { repository: 'Owner/Skills', directory, rulesFile }
      : undefined
    const provider = await factory(h.options)
    onTestFinished(() => provider.close())
    const request = h.servers.requests.at(-1)
    const sessionHome = request?.env.CODEX_HOME ?? ''
    expect(dirname(sessionHome)).toBe(
      join(codexStorageHome(h.options.home), 'session-homes'),
    )
    expect(await rules(join(sessionHome, 'AGENTS.md'))).toBe(expected)
    expect(await rules(configPath)).toBe(expected)
    expect(await rules(homePath)).toBe(personal)
    expect(
      request?.args.some((arg) => arg.startsWith('project_doc_max_bytes=')),
    ).toBe(false)
    await provider.close()
    h.options.conversationId = 'saved-thread'
  }
  expect(warnings).toEqual([
    'Codex home rules exist alongside the org rules file.',
    'Codex home rules exist alongside the org rules file.',
  ])
})

it('warns about a dangling Codex home link and starts without its text', async () => {
  const h = await skillProviders('codex')
  h.options.orgSkills = undefined
  await mkdir(join(h.home, '.codex'))
  await symlink('missing.md', join(h.home, '.codex', 'AGENTS.md'))
  const provider = await h.open()
  onTestFinished(() => provider.close())
  await provider.send(h.command)
  expect(h.warnings).toEqual([
    'The Codex home rules link points to a missing file.',
  ])
  expect(await rules(join(codexStorageHome(h.home), 'AGENTS.md'))).toBeNull()
})
