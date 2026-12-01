// @vitest-environment happy-dom

import { describe, expect, test, vi } from 'vitest'
import { HeldRequests } from '../../app/test-kit'
import { accessibleName, byRole } from '../../test-support/dom-queries'
import { FakeApiServer } from '../../test-support/fake-api'
import {
  holdAnimationFrames,
  MOUNTED_TEST_TIMEOUT,
} from '../../test-support/mount'
import { click, settle, typeText } from '../test-mount'
import {
  field,
  fileAt,
  lookup,
  mountedTab,
  rulesField,
  rulesOf,
  saveOff,
  settingsPath,
  settingsWith,
  settingsWrites,
  skillsOf,
  skillsPath,
  trustOf,
} from './test-skills'

vi.setConfig({ testTimeout: MOUNTED_TEST_TIMEOUT })

const hint =
  'Agents in every workspace follow this file. Changes here apply at the next start or resume of each cloud computer.'
const cleared = 'A new repository starts without a rules file.'
const suggestion = 'The repository has global/AGENTS.md.'

/** The names of the fields and the switch of a section, in their order. */
function controlsOf(section: HTMLElement): string[] {
  return Array.from(
    section.querySelectorAll('input, [role="switch"]'),
    accessibleName,
  )
}

describe('the rules file of an admin', () => {
  test('the empty field suggests global/AGENTS.md of the saved repository, Use this file only fills the field and moves the focus to it, Save sends the path without the trust choice, and a later trust change sends no path', async () => {
    holdAnimationFrames()
    const server = new FakeApiServer()
    server.json('GET', settingsPath, settingsWith(''))
    server.json(
      'GET',
      skillsPath,
      lookup({ skills: ['databases'], hasDefaultRulesFile: true }),
    )
    const view = await mountedTab(server)
    const loaded = {
      controls: controlsOf(skillsOf(view)),
      rules: rulesOf(view),
      saveOff: saveOff(view),
    }
    click(byRole('button', 'Use global/AGENTS.md as the rules file', view))
    const used = {
      rules: rulesOf(view),
      focused: document.activeElement === rulesField(view),
      saveOff: saveOff(view),
      writes: (await settingsWrites(server)).length,
    }
    server.json('PATCH', settingsPath, settingsWith('global/AGENTS.md'))
    server.json(
      'GET',
      skillsPath,
      lookup({
        skills: ['databases'],
        hasDefaultRulesFile: true,
        rulesFile: fileAt('global/AGENTS.md', 6_144),
      }),
    )
    click(byRole('button', 'Save repository', view))
    await settle()
    const stored = { rules: rulesOf(view), saveOff: saveOff(view) }
    server.json(
      'PATCH',
      settingsPath,
      settingsWith('global/AGENTS.md', {
        trustedSkillsRepository: 'acme/agent-skills',
      }),
    )
    click(byRole('switch', 'Trust this skills repository', view))
    click(byRole('button', 'Save repository', view))
    await settle()
    expect({
      loaded,
      used,
      stored,
      writes: await settingsWrites(server),
    }).toEqual({
      loaded: {
        controls: ['Repository', 'Rules file', 'Trust this skills repository'],
        rules: { value: '', hint, suggestion },
        saveOff: true,
      },
      used: {
        rules: { value: 'global/AGENTS.md', hint, suggestion: null },
        focused: true,
        saveOff: false,
        writes: 0,
      },
      stored: {
        rules: { value: 'global/AGENTS.md', hint, suggestion: null },
        saveOff: true,
      },
      writes: [
        {
          skillsRepository: 'acme/agent-skills',
          skillsRulesFile: 'global/AGENTS.md',
        },
        {
          skillsRepository: 'acme/agent-skills',
          trustedSkillsRepository: 'acme/agent-skills',
        },
      ],
    })
  })

  test('an emptied field and a switch turned off for the saved repository send an empty path and an empty grant', async () => {
    holdAnimationFrames()
    const server = new FakeApiServer()
    server.json(
      'GET',
      settingsPath,
      settingsWith('global/AGENTS.md', {
        trustedSkillsRepository: 'acme/agent-skills',
      }),
    )
    server.json('GET', skillsPath, lookup({ skills: ['databases'] }))
    const view = await mountedTab(server)
    const input = rulesField(view)
    if (!input) throw new Error('The Rules file field is missing.')
    typeText(input, '')
    click(byRole('switch', 'Trust this skills repository', view))
    server.json('PATCH', settingsPath, settingsWith(''))
    click(byRole('button', 'Save repository', view))
    await settle()
    expect(await settingsWrites(server)).toEqual([
      {
        skillsRepository: 'acme/agent-skills',
        skillsRulesFile: '',
        trustedSkillsRepository: '',
      },
    ])
  })

  test('another repository in the field empties the Rules file field with the hint of a new repository and no suggestion, a link to the same repository keeps the path, the saved repository gets its path back, and Save sends the same path typed for the new repository', async () => {
    holdAnimationFrames()
    const server = new FakeApiServer()
    server.json('GET', settingsPath, settingsWith('global/AGENTS.md'))
    server.json(
      'GET',
      skillsPath,
      lookup({
        skills: ['databases'],
        hasDefaultRulesFile: true,
        rulesFile: fileAt('global/AGENTS.md', 6_144),
      }),
    )
    const view = await mountedTab(server)
    const loaded = rulesOf(view)
    typeText(field(view), 'https://github.com/Acme/Agent-Skills')
    const link = rulesOf(view)
    typeText(field(view), 'acme/team-skills')
    const replaced = { rules: rulesOf(view), saveOff: saveOff(view) }
    typeText(field(view), 'agent-skills')
    const noName = rulesOf(view)
    typeText(field(view), 'acme/agent-skills')
    const back = { rules: rulesOf(view), saveOff: saveOff(view) }
    typeText(field(view), 'acme/team-skills')
    const input = rulesField(view)
    if (!input) throw new Error('The Rules file field is missing.')
    typeText(input, 'global/AGENTS.md')
    typeText(field(view), 'https://github.com/acme/team-skills')
    const typed = rulesOf(view)
    server.json(
      'PATCH',
      settingsPath,
      settingsWith('global/AGENTS.md', {
        skillsRepository: 'acme/team-skills',
      }),
    )
    server.json(
      'GET',
      skillsPath,
      lookup({
        repository: 'acme/team-skills',
        skills: ['release-notes'],
        hasDefaultRulesFile: true,
        rulesFile: fileAt('global/AGENTS.md', 2_048),
      }),
    )
    click(byRole('button', 'Save repository', view))
    await settle()
    expect({
      loaded,
      link,
      replaced,
      noName,
      back,
      typed,
      writes: await settingsWrites(server),
      stored: {
        repository: field(view).value,
        rules: rulesOf(view),
        saveOff: saveOff(view),
      },
    }).toEqual({
      loaded: { value: 'global/AGENTS.md', hint, suggestion: null },
      link: { value: 'global/AGENTS.md', hint, suggestion: null },
      replaced: {
        rules: { value: '', hint: `${cleared} ${hint}`, suggestion: null },
        saveOff: false,
      },
      noName: null,
      back: {
        rules: { value: 'global/AGENTS.md', hint, suggestion: null },
        saveOff: true,
      },
      typed: { value: 'global/AGENTS.md', hint, suggestion: null },
      writes: [
        {
          skillsRepository: 'https://github.com/acme/team-skills',
          skillsRulesFile: 'global/AGENTS.md',
        },
      ],
      stored: {
        repository: 'acme/team-skills',
        rules: { value: 'global/AGENTS.md', hint, suggestion: null },
        saveOff: true,
      },
    })
  })

  test('a trust change made while a path save waits stays, and the path settles to the spelling that the Worker saved', async () => {
    holdAnimationFrames()
    const server = new FakeApiServer()
    const held = new HeldRequests(server)
    server.json('GET', settingsPath, settingsWith(''))
    server.json('GET', skillsPath, lookup({ skills: ['databases'] }))
    const view = await mountedTab(server, { fetch: held.fetch })
    const input = rulesField(view)
    if (!input) throw new Error('The Rules file field is missing.')
    typeText(input, './global/AGENTS.md')
    server.json('PATCH', settingsPath, settingsWith('global/AGENTS.md'))
    held.holdAnswer('PATCH', settingsPath)
    click(byRole('button', 'Save repository', view))
    click(byRole('switch', 'Trust this skills repository', view))
    held.release('PATCH', settingsPath)
    await settle()
    expect({
      rules: rulesOf(view)?.value,
      trust: trustOf(view)?.on,
      saveOff: saveOff(view),
      writes: await settingsWrites(server),
    }).toEqual({
      rules: 'global/AGENTS.md',
      trust: true,
      saveOff: false,
      writes: [
        {
          skillsRepository: 'acme/agent-skills',
          skillsRulesFile: './global/AGENTS.md',
        },
      ],
    })
  })
})
