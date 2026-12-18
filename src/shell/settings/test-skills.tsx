import rulesStyles from '../../ui/components/settings/SkillsRulesFile.module.css'
import trustStyles from '../../ui/components/settings/SkillsTrust.module.css'
import { act } from 'react'
import { ComputerModel } from '../../app/computer-model'
import { ManualDelay, requestLines } from '../../app/test-kit'
import {
  orgSettingsPaths,
  type OrgSettingsResponse,
  type SkillsRepositoryLookupResponse,
  type SkillsRulesFileLookup,
} from '../../shared/org-settings'
import { byRole, queryByRole } from '../../test-support/dom-queries'
import type { FakeApiServer } from '../../test-support/fake-api'
import { coreFixtures, FAKE_IDS } from '../../test-support/fixtures/core'
import { mountScreen, settle } from '../test-mount'
import { startedApp } from '../test-render'
import { SkillsTab } from './SkillsTab'

/** The lookup route of the skills of Acme. */
export const skillsPath = orgSettingsPaths.skills(FAKE_IDS.org)

/** The settings route of Acme, which saves the skills repository. */
export const settingsPath = orgSettingsPaths.settings(FAKE_IDS.org)

/**
 * The startup script that the admin saves on the Cloud computer tab while
 * the Skills draft waits.
 */
export const script = 'npm run dev'

type App = Awaited<ReturnType<typeof startedApp>>

/**
 * Saves the startup script of Acme, as the Cloud computer tab does. The
 * answer of its save gives the settings that the server holds, also the
 * save of another admin, and every tab of the org shares them.
 */
export async function saveStartupScript(app: App): Promise<void> {
  const computer = new ComputerModel(
    app.org(FAKE_IDS.org),
    new ManualDelay().delay,
  )
  await act(() => computer.saveScript('startupScript', script))
  await settle()
}

/** A lookup of acme/agent-skills that found these skills, or a notice. */
export function lookup(
  fields: Partial<SkillsRepositoryLookupResponse>,
): SkillsRepositoryLookupResponse {
  return {
    repository: 'acme/agent-skills',
    skills: [],
    notice: null,
    clashes: [],
    ...fields,
  }
}

/**
 * The settings of Acme, which saved acme/agent-skills untrusted, with this
 * saved rules file and these other fields.
 */
export function settingsWith(
  skillsRulesFile: string,
  fields: Partial<OrgSettingsResponse['settings']> = {},
): OrgSettingsResponse {
  const { settings } = coreFixtures().settings
  return { settings: { ...settings, skillsRulesFile, ...fields } }
}

/** What the lookup found at a saved path: a file of this size. */
export function fileAt(
  path: string,
  sizeBytes: number | null,
): SkillsRulesFileLookup {
  return { path, kind: 'file', sizeBytes }
}

/**
 * The Skills tab of Acme, for the person of the server, with its app.
 * `overrides` changes the services of the app, such as a fetch that holds
 * requests.
 */
export async function openedTab(
  server: FakeApiServer,
  overrides: Parameters<typeof startedApp>[1] = {},
): Promise<{ app: App; view: HTMLElement }> {
  const app = await startedApp(server, overrides)
  const acme = app.orgs.get().find((item) => item.id === FAKE_IDS.org)
  if (!acme) throw new Error('The fake org is missing.')
  const view = mountScreen(app, <SkillsTab org={acme} />)
  await settle()
  return { app, view }
}

/** The Skills tab of Acme, as `openedTab` gives it, without its app. */
export async function mountedTab(
  server: FakeApiServer,
  overrides: Parameters<typeof startedApp>[1] = {},
): Promise<HTMLElement> {
  return (await openedTab(server, overrides)).view
}

/** The Skills section of the tab. */
export function skillsOf(view: HTMLElement): HTMLElement {
  const section = Array.from(view.querySelectorAll('section')).find(
    (item) => item.querySelector('h2')?.textContent === 'Skills',
  )
  if (!section) throw new Error('The Skills section is missing.')
  return section
}

/** The names in the list of skills, or `null` without a list. */
export function listed(view: HTMLElement): (string | null)[] | null {
  const list = queryByRole('list', 'Skills in the repository', view)
  return list
    ? Array.from(list.querySelectorAll('li'), (item) => item.textContent)
    : null
}

/** The Repository field of an admin. */
export function field(view: HTMLElement): HTMLInputElement {
  const input = byRole('textbox', 'Repository', view)
  if (!(input instanceof HTMLInputElement)) throw new Error('No field.')
  return input
}

/** Whether Save repository is off, also while it keeps the focus. */
export function saveOff(view: HTMLElement): boolean {
  const button = byRole('button', 'Save repository', view)
  if (!(button instanceof HTMLButtonElement)) throw new Error('No button.')
  return button.disabled || button.closest('[aria-disabled="true"]') !== null
}

/** The trust switch of an admin, which shows only while the field names a repository. */
function trustSwitch(view: HTMLElement): HTMLElement | null {
  return queryByRole('switch', 'Trust this skills repository', view)
}

/**
 * The trust choice that the section of an admin shows: whether the switch
 * is on, and the text of its hint, or `null` while the switch is hidden.
 */
export function trustOf(
  view: HTMLElement,
): { on: boolean; hint: string | null } | null {
  const control = trustSwitch(view)
  if (!control) return null
  const row = control.closest(`.${trustStyles.trust}`)
  return {
    on: control.getAttribute('aria-checked') === 'true',
    hint: row?.querySelector(`.${trustStyles.hint}`)?.textContent ?? null,
  }
}

/** The Rules file field of an admin, or `null` while it is hidden. */
export function rulesField(view: HTMLElement): HTMLInputElement | null {
  const input = queryByRole('textbox', 'Rules file', view)
  if (input === null) return null
  if (!(input instanceof HTMLInputElement)) throw new Error('No field.')
  return input
}

/** The lines under a field, as a screen reader reads them. */
function linesOf(input: HTMLElement): string {
  return (input.getAttribute('aria-describedby') ?? '')
    .split(' ')
    .filter(Boolean)
    .map((id) => document.getElementById(id)?.textContent ?? '')
    .join(' ')
}

/**
 * The Rules file field that the section of an admin shows: its text, its
 * hint, and the line of its suggestion without the button, or `null`
 * while the field is hidden.
 */
export function rulesOf(
  view: HTMLElement,
): { value: string; hint: string; suggestion: string | null } | null {
  const input = rulesField(view)
  if (!input) return null
  const line = input
    .closest(`.${rulesStyles.field}`)
    ?.querySelector(`.${rulesStyles.found}`)
  return {
    value: input.value,
    hint: linesOf(input),
    suggestion: line?.textContent ?? null,
  }
}

/** The number of lookups of the skills that the server got. */
export function lookups(server: FakeApiServer): number {
  return requestLines(server).filter((line) => line === `GET ${skillsPath}`)
    .length
}

/** The bodies of the saves of the settings, in their order. */
export function settingsWrites(server: FakeApiServer): Promise<unknown[]> {
  const writes = server.requests.filter(
    (request) =>
      request.method === 'PATCH' &&
      new URL(request.url).pathname === settingsPath,
  )
  return Promise.all(writes.map((request) => request.clone().json()))
}
