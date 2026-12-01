// @vitest-environment happy-dom

import { act } from 'react'
import { describe, expect, test, vi } from 'vitest'
import { ComputerModel } from '../../app/computer-model'
import { HeldRequests, ManualDelay } from '../../app/test-kit'
import { byRole } from '../../test-support/dom-queries'
import { FakeApiServer } from '../../test-support/fake-api'
import { FAKE_IDS } from '../../test-support/fixtures/core'
import {
  holdAnimationFrames,
  MOUNTED_TEST_TIMEOUT,
} from '../../test-support/mount'
import { click, mountScreen, settle, typeText } from '../test-mount'
import { startedApp } from '../test-render'
import { ComputerSettings } from './ComputerTab'
import {
  field,
  lookup,
  mountedTab,
  rulesField,
  rulesOf,
  saveOff,
  settingsPath,
  settingsWith,
  settingsWrites,
  skillsPath,
  trustOf,
} from './test-skills'

vi.setConfig({ testTimeout: MOUNTED_TEST_TIMEOUT })

/** The startup script that the admin saves while the Skills draft waits. */
const script = 'npm run dev'

/**
 * Saves the startup script of the tab. The answer of its save gives the
 * settings that the server holds, also the save of another admin.
 */
function saveStartupScript(view: HTMLElement): void {
  const editor = byRole('textbox', 'Startup script', view)
  const section = editor.closest('section')
  if (!section) throw new Error('The Startup script section is missing.')
  typeText(editor, script)
  click(byRole('button', 'Save script', section))
}

/**
 * The tab of Acme with a computer model of the test, so that the test can
 * read the settings again while a save waits.
 */
async function tabWithModel(server: FakeApiServer, held: HeldRequests) {
  const app = await startedApp(server, { fetch: held.fetch })
  const acme = app.orgs.get().find((item) => item.id === FAKE_IDS.org)
  if (!acme) throw new Error('The fake org is missing.')
  await app.org(acme.id).reload('builds')
  const computer = new ComputerModel(app.org(acme.id), new ManualDelay().delay)
  await computer.load()
  await computer.loadSkills()
  const view = mountScreen(
    app,
    <ComputerSettings computer={computer} org={acme} />,
  )
  return { computer, view }
}

describe('the Skills draft of an admin while another admin saves', () => {
  test('a trust change shows the path that another admin saved since, and Save sends the grant without a path', async () => {
    holdAnimationFrames()
    const server = new FakeApiServer()
    server.json('GET', settingsPath, settingsWith('old.md'))
    server.json('GET', skillsPath, lookup({ skills: ['databases'] }))
    const view = await mountedTab(server)
    click(byRole('switch', 'Trust this skills repository', view))
    // Another admin saved new.md, and the answer of the script save has it.
    server.json(
      'PATCH',
      settingsPath,
      settingsWith('new.md', { startupScript: script }),
    )
    saveStartupScript(view)
    await settle()
    const shown = { rules: rulesOf(view)?.value, trust: trustOf(view)?.on }
    server.json(
      'PATCH',
      settingsPath,
      settingsWith('new.md', {
        startupScript: script,
        trustedSkillsRepository: 'acme/agent-skills',
      }),
    )
    click(byRole('button', 'Save repository', view))
    await settle()
    expect({ shown, writes: await settingsWrites(server) }).toEqual({
      shown: { rules: 'new.md', trust: true },
      writes: [
        { startupScript: script },
        {
          skillsRepository: 'acme/agent-skills',
          trustedSkillsRepository: 'acme/agent-skills',
        },
      ],
    })
  })

  test('a path change shows the trust that another admin turned off since, and Save sends the path without a grant', async () => {
    holdAnimationFrames()
    const server = new FakeApiServer()
    server.json(
      'GET',
      settingsPath,
      settingsWith('', { trustedSkillsRepository: 'acme/agent-skills' }),
    )
    server.json('GET', skillsPath, lookup({ skills: ['databases'] }))
    const view = await mountedTab(server)
    const input = rulesField(view)
    if (!input) throw new Error('The Rules file field is missing.')
    typeText(input, 'global/AGENTS.md')
    // Another admin turned trust off, and the answer of the script save has it.
    server.json(
      'PATCH',
      settingsPath,
      settingsWith('', { startupScript: script }),
    )
    saveStartupScript(view)
    await settle()
    const shown = { rules: rulesOf(view)?.value, trust: trustOf(view)?.on }
    server.json(
      'PATCH',
      settingsPath,
      settingsWith('global/AGENTS.md', { startupScript: script }),
    )
    click(byRole('button', 'Save repository', view))
    await settle()
    expect({ shown, writes: await settingsWrites(server) }).toEqual({
      shown: { rules: 'global/AGENTS.md', trust: false },
      writes: [
        { startupScript: script },
        {
          skillsRepository: 'acme/agent-skills',
          skillsRulesFile: 'global/AGENTS.md',
        },
      ],
    })
  })

  test('a path change keeps its repository as a new one after another admin saved another repository, with the switch off, and Save sends no grant for it', async () => {
    holdAnimationFrames()
    const server = new FakeApiServer()
    server.json(
      'GET',
      settingsPath,
      settingsWith('', { trustedSkillsRepository: 'acme/agent-skills' }),
    )
    server.json('GET', skillsPath, lookup({ skills: ['databases'] }))
    const view = await mountedTab(server)
    const input = rulesField(view)
    if (!input) throw new Error('The Rules file field is missing.')
    typeText(input, 'global/AGENTS.md')
    // Another admin saved acme/team-skills, and the server now holds it.
    const replaced = settingsWith('', {
      startupScript: script,
      skillsRepository: 'acme/team-skills',
    })
    server.json('GET', settingsPath, replaced)
    server.json('PATCH', settingsPath, replaced)
    server.json(
      'GET',
      skillsPath,
      lookup({ repository: 'acme/team-skills', skills: ['release-notes'] }),
    )
    saveStartupScript(view)
    await settle()
    const shown = {
      repository: field(view).value,
      rules: rulesOf(view)?.value,
      trust: trustOf(view)?.on,
    }
    server.json(
      'PATCH',
      settingsPath,
      settingsWith('global/AGENTS.md', { startupScript: script }),
    )
    server.json('GET', skillsPath, lookup({ skills: ['databases'] }))
    click(byRole('button', 'Save repository', view))
    await settle()
    expect({ shown, writes: await settingsWrites(server) }).toEqual({
      shown: {
        repository: 'acme/agent-skills',
        rules: 'global/AGENTS.md',
        trust: false,
      },
      writes: [
        { startupScript: script },
        {
          skillsRepository: 'acme/agent-skills',
          skillsRulesFile: 'global/AGENTS.md',
          trustedSkillsRepository: '',
        },
      ],
    })
  })

  test('a failed trust save keeps the switch on, also after a newer path of another admin arrived while the save waited', async () => {
    holdAnimationFrames()
    const server = new FakeApiServer()
    const held = new HeldRequests(server)
    server.json('GET', settingsPath, settingsWith('old.md'))
    server.json('GET', skillsPath, lookup({ skills: ['databases'] }))
    const { computer, view } = await tabWithModel(server, held)
    click(byRole('switch', 'Trust this skills repository', view))
    server.json(
      'PATCH',
      settingsPath,
      { error: { code: 'internal', message: 'The request failed.' } },
      500,
    )
    held.holdAnswer('PATCH', settingsPath)
    click(byRole('button', 'Save repository', view))
    // Another admin saved new.md, and a read of the settings brings it.
    server.json('GET', settingsPath, settingsWith('new.md'))
    await act(() => computer.load())
    held.release('PATCH', settingsPath)
    await settle()
    expect({
      rules: rulesOf(view)?.value,
      trust: trustOf(view)?.on,
      saveOff: saveOff(view),
      writes: await settingsWrites(server),
    }).toEqual({
      rules: 'new.md',
      trust: true,
      saveOff: false,
      writes: [
        {
          skillsRepository: 'acme/agent-skills',
          trustedSkillsRepository: 'acme/agent-skills',
        },
      ],
    })
  })
})
