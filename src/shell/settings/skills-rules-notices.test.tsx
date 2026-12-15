// @vitest-environment happy-dom

import { act } from 'react'
import { describe, expect, test, vi } from 'vitest'
import noticeStyles from '../../ui/components/common/Notice.module.css'
import skillListStyles from '../../ui/components/settings/SkillList.module.css'
import { ComputerModel } from '../../app/computer-model'
import { ManualDelay } from '../../app/test-kit'
import type { SkillsRepositoryLookupResponse } from '../../shared/org-settings'
import { FakeApiServer } from '../../test-support/fake-api'
import { FAKE_IDS } from '../../test-support/fixtures/core'
import {
  holdAnimationFrames,
  MOUNTED_TEST_TIMEOUT,
} from '../../test-support/mount'
import { mountScreen } from '../test-mount'
import { startedApp, textOf } from '../test-render'
import { ComputerSettings } from './ComputerTab'
import {
  fileAt,
  lookup,
  rulesOf,
  settingsPath,
  settingsWith,
  skillsOf,
  skillsPath,
} from './test-skills'

vi.setConfig({ testTimeout: MOUNTED_TEST_TIMEOUT })

const suggestion = 'The repository has global/AGENTS.md.'

/** The notices and the list of skills under the fields, in their order. */
function resultsOf(section: HTMLElement): string[] {
  return Array.from(
    section.querySelectorAll(
      `.${noticeStyles.notice}, .${skillListStyles.skills}`,
    ),
    (part) => textOf(part.outerHTML),
  )
}

describe('the notices of the rules file of an admin', () => {
  test('each answer of the lookup shows the notice of the saved path first among the results, and the suggestion only for a whole tree with global/AGENTS.md', async () => {
    holdAnimationFrames()
    const server = new FakeApiServer()
    const app = await startedApp(server)
    const acme = app.orgs.get().find((item) => item.id === FAKE_IDS.org)
    if (!acme) throw new Error('The fake org is missing.')
    await app.org(FAKE_IDS.org).reload('builds')
    const computer = new ComputerModel(
      app.org(FAKE_IDS.org),
      new ManualDelay().delay,
    )
    await computer.load()
    const view = mountScreen(
      app,
      <ComputerSettings computer={computer} org={acme} />,
    )
    // The results under the fields, and the suggestion of the field.
    const shown = async (
      path: string,
      answer: Partial<SkillsRepositoryLookupResponse>,
    ) => {
      server.json('GET', settingsPath, settingsWith(path))
      await act(() => computer.load())
      server.json(
        'GET',
        skillsPath,
        lookup({ skills: ['databases'], ...answer }),
      )
      await act(() => computer.loadSkills())
      return {
        results: resultsOf(skillsOf(view)),
        suggestion: rulesOf(view)?.suggestion ?? null,
      }
    }
    const whole = { hasDefaultRulesFile: true }
    const list = '1 skill databases'
    const note =
      'The repository is too large to list in full. Agents still get all of its skills.'
    const listOnly = { results: [list], suggestion: null }
    expect({
      suggested: await shown('', whole),
      withoutDefault: await shown('', { hasDefaultRulesFile: false }),
      cutTree: await shown('', { notice: 'incomplete' }),
      missing: await shown('global/AGENT.md', {
        ...whole,
        rulesFile: { path: 'global/AGENT.md', kind: 'missing' },
      }),
      large: await shown('global/AGENTS.md', {
        ...whole,
        rulesFile: fileAt('global/AGENTS.md', 32_769),
      }),
      atLimit: await shown('global/AGENTS.md', {
        ...whole,
        rulesFile: fileAt('global/AGENTS.md', 32_768),
      }),
      unknownSize: await shown('global/AGENTS.md', {
        ...whole,
        rulesFile: fileAt('global/AGENTS.md', null),
      }),
      link: await shown('global/AGENTS.md', {
        ...whole,
        rulesFile: { path: 'global/AGENTS.md', kind: 'link' },
      }),
      otherPath: await shown('global/AGENTS.md', {
        ...whole,
        rulesFile: { path: 'global/OLD.md', kind: 'missing' },
      }),
      cutTreeWithPath: await shown('global/AGENTS.md', {
        notice: 'incomplete',
      }),
      private: await shown('global/AGENTS.md', {
        skills: [],
        notice: 'private',
      }),
    }).toEqual({
      suggested: { results: [list], suggestion },
      withoutDefault: listOnly,
      cutTree: { results: [`${list} ${note}`], suggestion: null },
      missing: {
        results: [
          'global/AGENT.md was not found The repository has no file at this path, so agents get no rules from it. Check the path, then save.',
          list,
        ],
        suggestion: null,
      },
      large: {
        results: [
          'global/AGENTS.md is over 32 KB Agents still follow all of it, but it takes up context in every session.',
          list,
        ],
        suggestion: null,
      },
      atLimit: listOnly,
      unknownSize: listOnly,
      link: listOnly,
      otherPath: listOnly,
      cutTreeWithPath: { results: [`${list} ${note}`], suggestion: null },
      private: {
        results: [
          'acme/agent-skills is private Agents get no skills or rules from it. Choose a public repository, then save.',
        ],
        suggestion: null,
      },
    })
  })
})
