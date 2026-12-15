// @vitest-environment happy-dom

import { describe, expect, test } from 'vitest'
import type { AgentChoice } from '../../shared/generated/AgentChoice'
import { rows } from '../../chat/components/model-picker-test-kit'
import { HeldRequests } from '../../app/test-kit'
import { ACCOUNT_PATHS } from '../../shared/account'
import {
  accessibleName,
  byRole,
  shownToasts,
} from '../../test-support/dom-queries'
import { FakeApiServer } from '../../test-support/fake-api'
import { coreFixtures, fakeUser } from '../../test-support/fixtures/core'
import { holdAnimationFrames } from '../../test-support/mount'
import { click, mountScreen, settle } from '../test-mount'
import { startedApp } from '../test-render'
import { AccountTabContent } from './AccountTabContent'
import { sectionTitled } from './test-markup'

const name = 'Merge queue model and effort'
const path = ACCOUNT_PATHS.mergeQueueModel

const sonnetMedium: AgentChoice = {
  agent: 'claude',
  model: 'Sonnet 5.5',
  effort: 'medium',
  fast: false,
}

/**
 * The Preferences tab of an account whose saved merge queue model is
 * `saved`, mounted, with the trigger of the merge queue model. The saved
 * default of new workspaces is that of the core fixtures, or `savedDefault`
 * when given.
 */
async function mountMergeQueue(
  saved: AgentChoice | null,
  savedDefault: AgentChoice = coreFixtures().account.defaultChoice,
) {
  holdAnimationFrames()
  const server = new FakeApiServer()
  server.json('GET', ACCOUNT_PATHS.account, {
    ...coreFixtures().account,
    defaultChoice: savedDefault,
    mergeQueueChoice: saved,
  })
  const held = new HeldRequests(server)
  const app = await startedApp(server, { fetch: held.fetch })
  const view = mountScreen(
    app,
    <AccountTabContent connect={null} tab="preferences" user={fakeUser} />,
  )
  const section = sectionTitled(view, 'Merge queue')
  const trigger = () => {
    const button = section.querySelector('[aria-haspopup="menu"]')
    if (!(button instanceof HTMLElement)) throw new Error('No picker trigger')
    return button
  }
  /** The bodies of the saves of the merge queue model, in their order. */
  const sent = () =>
    Promise.all(
      server.requests
        .filter((request) => request.method === 'PUT')
        .map((request) => request.json()),
    )
  return { server, held, section, trigger, sent }
}

/** The text of the error under the picker, or null. */
function errorOf(section: HTMLElement): string | null {
  return section.querySelector('[role="alert"]')?.textContent ?? null
}

describe('the merge queue model of Preferences', () => {
  test('without a saved model the picker reads Same as default model, its menu marks only that row and has no Effort or Fast, and a pick of a favourite saves it', async () => {
    const { server, section, trigger, sent } = await mountMergeQueue(null)
    const before = accessibleName(trigger())
    const text = section.textContent
    click(trigger())
    const menu = rows(name)
    server.json('PUT', path, { choice: sonnetMedium })
    click(byRole('menuitemradio', 'Sonnet 5.5 Medium'))
    await settle()
    expect({
      before,
      text,
      menu,
      sent: await sent(),
      after: accessibleName(trigger()),
    }).toEqual({
      before: `${name}: Same as default model`,
      text: 'Merge queueHow the merge queue rebases the pull requests that you add.Model and effortSame as default modelEach time the merge queue rebases a pull request that you added, it starts a new session with this model. Same as default model uses your model for new workspaces.',
      menu: [
        { role: 'menuitemradio', name: 'Same as default model', on: 'true' },
        { role: 'menuitemradio', name: 'Opus 5.5 High', on: 'false' },
        { role: 'menuitemradio', name: 'Opus 5.5 Max', on: 'false' },
        { role: 'menuitemradio', name: 'Sonnet 5.5 Medium', on: 'false' },
        { role: 'menuitemradio', name: 'GPT-6.1 Sol High', on: 'false' },
        { role: 'menuitemradio', name: 'GPT-6 Astra Medium', on: 'false' },
        { role: 'menuitem', name: 'All models', on: null },
      ],
      sent: [{ choice: sonnetMedium }],
      after: `${name}: Sonnet 5.5, Medium`,
    })
  })

  test('while the picker follows a saved default that no favourite shares, All models marks no row, and a pick there takes the effort and fast mode of the default', async () => {
    const opusLowFast: AgentChoice = {
      agent: 'claude',
      model: 'Opus 5.5',
      effort: 'low',
      fast: true,
    }
    const { server, trigger, sent } = await mountMergeQueue(null, opusLowFast)
    click(trigger())
    click(byRole('menuitem', 'All models', byRole('menu', name)))
    const allModels = rows('All models')
    const solLowFast: AgentChoice = {
      agent: 'codex',
      model: 'GPT-6.1 Sol',
      effort: 'low',
      fast: true,
    }
    server.json('PUT', path, { choice: solLowFast })
    click(byRole('menuitemradio', 'GPT-6.1 Sol', byRole('menu', 'All models')))
    await settle()
    expect({ allModels, sent: await sent() }).toEqual({
      allModels: [
        { role: 'menuitemradio', name: 'Opus 5.5', on: 'false' },
        { role: 'menuitemradio', name: 'Sonnet 5.5', on: 'false' },
        { role: 'menuitemradio', name: 'Fable 5.1', on: 'false' },
        { role: 'menuitemradio', name: 'GPT-6.1 Sol', on: 'false' },
        { role: 'menuitemradio', name: 'GPT-6 Astra', on: 'false' },
      ],
      sent: [{ choice: solLowFast }],
    })
  })

  test('a saved model shows with Effort in its menu, a failed save of Same as default model keeps it with an error under the picker, and a pick of that row clears it', async () => {
    const { server, held, section, trigger, sent } =
      await mountMergeQueue(sonnetMedium)
    const saved = accessibleName(trigger())
    click(trigger())
    const menu = rows(name)
    const error = {
      code: 'models_unavailable',
      message: 'The models are not available.',
    }
    server.json('PUT', path, { error }, 503)
    held.holdAnswer('PUT', path)
    click(byRole('menuitemradio', 'Same as default model'))
    await settle()
    const saving = {
      name: accessibleName(trigger()),
      disabled: trigger().hasAttribute('disabled'),
    }
    held.release('PUT', path)
    await settle()
    const failed = {
      name: accessibleName(trigger()),
      error: errorOf(section),
      toasts: shownToasts().length,
    }
    server.json('PUT', path, { choice: null })
    click(trigger())
    click(byRole('menuitemradio', 'Same as default model'))
    await settle()
    expect({
      saved,
      menu,
      saving,
      failed,
      cleared: { name: accessibleName(trigger()), error: errorOf(section) },
      sent: await sent(),
    }).toEqual({
      saved: `${name}: Sonnet 5.5, Medium`,
      menu: [
        { role: 'menuitemradio', name: 'Same as default model', on: 'false' },
        { role: 'menuitemradio', name: 'Opus 5.5 High', on: 'false' },
        { role: 'menuitemradio', name: 'Opus 5.5 Max', on: 'false' },
        { role: 'menuitemradio', name: 'Sonnet 5.5 Medium', on: 'true' },
        { role: 'menuitemradio', name: 'GPT-6.1 Sol High', on: 'false' },
        { role: 'menuitemradio', name: 'GPT-6 Astra Medium', on: 'false' },
        { role: 'menuitem', name: 'All models', on: null },
        { role: 'menuitem', name: 'Effort Medium', on: null },
      ],
      saving: { name: `${name}: Same as default model`, disabled: true },
      failed: {
        name: `${name}: Sonnet 5.5, Medium`,
        error: "The model wasn't saved. Try again.",
        toasts: 0,
      },
      cleared: { name: `${name}: Same as default model`, error: null },
      sent: [{ choice: null }, { choice: null }],
    })
  })
})
