// @vitest-environment happy-dom

import { describe, expect, test, vi } from 'vitest'
import type { OrgSettingsResponse } from '../../shared/org-settings'
import { byRole } from '../../test-support/dom-queries'
import { FakeApiServer } from '../../test-support/fake-api'
import {
  holdAnimationFrames,
  MOUNTED_TEST_TIMEOUT,
} from '../../test-support/mount'
import { click, settle, typeText } from '../test-mount'
import {
  field,
  lookup,
  openedTab,
  rulesField,
  rulesOf,
  saveOff,
  saveStartupScript,
  script,
  settingsPath,
  settingsWith,
  settingsWrites,
  skillsPath,
  trustOf,
} from './test-skills'

vi.setConfig({ testTimeout: MOUNTED_TEST_TIMEOUT })

/**
 * The tab of an admin with acme/agent-skills saved with a rules file, in
 * which the admin typed `text` in the Repository field.
 */
async function typedTab(server: FakeApiServer, text: string) {
  server.json('GET', settingsPath, settingsWith('global/AGENTS.md'))
  server.json('GET', skillsPath, lookup({ skills: ['databases'] }))
  const { app, view } = await openedTab(server)
  typeText(field(view), text)
  return { app, view }
}

/**
 * The settings after another admin saved acme/team-skills with this path
 * and these other fields. The server answers each read and save with them,
 * also the save of the startup script, which brings them to the tab.
 */
function teamSaved(
  server: FakeApiServer,
  path: string,
  fields: Partial<OrgSettingsResponse['settings']> = {},
): void {
  const team = settingsWith(path, {
    skillsRepository: 'acme/team-skills',
    ...fields,
  })
  server.json('GET', settingsPath, team)
  server.json('PATCH', settingsPath, team)
  server.json(
    'GET',
    skillsPath,
    lookup({ repository: 'acme/team-skills', skills: ['release-notes'] }),
  )
}

describe('the Skills draft of a new repository while another admin saves it', () => {
  test('a typed repository without a path or trust choice takes the path and the trust that another admin saved for it since, and Save sends neither', async () => {
    holdAnimationFrames()
    const server = new FakeApiServer()
    const { app, view } = await typedTab(
      server,
      'https://github.com/acme/team-skills',
    )
    const typed = { rules: rulesOf(view)?.value, trust: trustOf(view)?.on }
    teamSaved(server, 'team.md', {
      startupScript: script,
      trustedSkillsRepository: 'acme/team-skills',
    })
    await saveStartupScript(app)
    const shown = {
      rules: rulesOf(view)?.value,
      trust: trustOf(view)?.on,
      saveOff: saveOff(view),
    }
    click(byRole('button', 'Save repository', view))
    await settle()
    expect({
      typed,
      shown,
      writes: await settingsWrites(server),
      saved: { repository: field(view).value, saveOff: saveOff(view) },
    }).toEqual({
      typed: { rules: '', trust: false },
      shown: { rules: 'team.md', trust: true, saveOff: false },
      writes: [
        { startupScript: script },
        { skillsRepository: 'https://github.com/acme/team-skills' },
      ],
      saved: { repository: 'acme/team-skills', saveOff: true },
    })
  })

  test('a typed repository without a path or trust choice sends neither, also when another admin saved it with both and the tab never read them, and then shows them', async () => {
    holdAnimationFrames()
    const server = new FakeApiServer()
    const { view } = await typedTab(server, 'acme/team-skills')
    // The Worker keeps both, because the Save names the repository it holds.
    teamSaved(server, 'team.md', {
      trustedSkillsRepository: 'acme/team-skills',
    })
    click(byRole('button', 'Save repository', view))
    await settle()
    expect({
      writes: await settingsWrites(server),
      saved: {
        rules: rulesOf(view)?.value,
        trust: trustOf(view)?.on,
        saveOff: saveOff(view),
      },
    }).toEqual({
      writes: [{ skillsRepository: 'acme/team-skills' }],
      saved: { rules: 'team.md', trust: true, saveOff: true },
    })
  })

  test('a path typed and trust turned on for a typed repository stay after another admin saved it with another path and no trust, and Save sends both', async () => {
    holdAnimationFrames()
    const server = new FakeApiServer()
    const { app, view } = await typedTab(server, 'acme/team-skills')
    const input = rulesField(view)
    if (!input) throw new Error('The Rules file field is missing.')
    typeText(input, 'docs/AGENTS.md')
    click(byRole('switch', 'Trust this skills repository', view))
    teamSaved(server, 'team.md', { startupScript: script })
    await saveStartupScript(app)
    const shown = { rules: rulesOf(view)?.value, trust: trustOf(view)?.on }
    click(byRole('button', 'Save repository', view))
    await settle()
    expect({ shown, writes: await settingsWrites(server) }).toEqual({
      shown: { rules: 'docs/AGENTS.md', trust: true },
      writes: [
        { startupScript: script },
        {
          skillsRepository: 'acme/team-skills',
          skillsRulesFile: 'docs/AGENTS.md',
          trustedSkillsRepository: 'acme/team-skills',
        },
      ],
    })
  })
})
