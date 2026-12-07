import { symlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

import { expect, it } from 'vitest'

import { skillProviders } from '../../test-support/skill-providers'
import { readOrgRules } from './rules-file'

const unreadable = 'The org rules file could not be read from the skills copy.'
const outside = 'The org rules file path leaves the skills copy.'
const outsideImport = 'An import of the org rules file leaves the skills copy.'

it('expands relative imports from the target of a link, including code, through five files', async () => {
  const h = await skillProviders('claude')
  h.options.orgSkills = {
    repository: 'Owner/Skills',
    directory: h.copy,
    rulesFile: 'rules.md',
  }
  await h.write('global/main.md', '```\n@parts/one.md\n```\n@parts/one.md')
  await h.write('global/parts/one.md', 'One @../main.md @two.md')
  await h.write('global/parts/two.md', 'Two @three.md')
  await h.write('global/parts/three.md', 'Three @four.md')
  await h.write('global/parts/four.md', 'Four @five.md')
  await h.write('global/parts/five.md', 'Five')
  await symlink('global/main.md', join(h.copy, 'rules.md'))

  expect(await readOrgRules(h.options)).toBe(
    '```\nOne \\@../main.md Two Three Four \\@five.md\n```\nOne \\@../main.md Two Three Four \\@five.md',
  )
  expect(h.warnings).toEqual([])
})

it('keeps mentions and imports that Claude would find across Markdown tokens as text', async () => {
  const h = await skillProviders('claude')
  const rulesFile = 'rules.md'
  h.options.orgSkills = {
    repository: 'Owner/Skills',
    directory: h.copy,
    rulesFile,
  }
  await h.write('outside.md', 'This text must stay outside the copy.', h.home)
  const outsidePath = join(h.home, 'outside.md')
  await h.write(
    rulesFile,
    [
      `@${outsidePath} @~/outside.md @../../../outside.md @missing.md`,
      '**b**@bold.md `x`@code.md',
      '\\*@escape.md [@link.md](https://example.test)',
      '\\@escaped.md \\\\@slashes.md',
      'Ask @member or mail me@example.test.',
      '@link-out @broken',
    ].join('\n'),
  )
  await symlink(outsidePath, join(h.copy, 'link-out'))
  await symlink('missing.md', join(h.copy, 'broken'))

  expect(await readOrgRules(h.options)).toBe(
    [
      `\\@${outsidePath} \\@~/outside.md \\@../../../outside.md \\@missing.md`,
      '**b**\\@bold.md `x`\\@code.md',
      '\\*\\@escape.md [\\@link.md](https://example.test)',
      '\\@escaped.md \\\\\\@slashes.md',
      'Ask \\@member or mail me@example.test.',
      '\\@link-out \\@broken',
    ].join('\n'),
  )
  expect(h.warnings).toEqual(Array<string>(4).fill(outsideImport))
})

it('warns for a refused or unreadable saved path and loads no rules', async () => {
  const h = await skillProviders('claude')
  await h.write('global/rules.md', 'Rules')
  await writeFile(join(h.copy, 'binary.md'), Buffer.from([0xff]))
  const outsidePath = join(h.home, 'outside.md')
  await h.write('outside.md', 'Outside rules', h.home)
  await symlink(outsidePath, join(h.copy, 'link-out'))
  await symlink('missing.md', join(h.copy, 'broken'))
  for (const [rulesFile, warning] of [
    [outsidePath, outside],
    ['~/outside.md', outside],
    ['../../../missing.md', outside],
    ['link-out', outside],
    ['missing.md', unreadable],
    ['broken', unreadable],
    ['global', unreadable],
    ['binary.md', unreadable],
  ]) {
    h.options.orgSkills = {
      repository: 'Owner/Skills',
      directory: h.copy,
      rulesFile,
    }
    expect(await readOrgRules(h.options), rulesFile).toBeNull()
    expect(h.warnings.pop(), rulesFile).toBe(warning)
  }
  expect(h.warnings).toEqual([])
})

it('warns at more than 32 KiB in UTF-8 and reads the whole file', async () => {
  const h = await skillProviders('claude')
  const rulesFile = 'rules.md'
  h.options.orgSkills = {
    repository: 'Owner/Skills',
    directory: h.copy,
    rulesFile,
  }
  const text = 'é'.repeat(16_384)
  await h.write(rulesFile, text)
  expect(await readOrgRules(h.options)).toBe(text)
  expect(h.warnings).toEqual([])
  await h.write(rulesFile, `${text}!`)
  expect(await readOrgRules(h.options)).toBe(`${text}!`)
  expect(h.warnings).toEqual([
    'The org rules file exceeds 32 KiB. It will load in full.',
  ])
})
