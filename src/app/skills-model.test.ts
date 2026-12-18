import { expect, onTestFinished, test } from 'vitest'
import { orgSettingsPaths } from '../shared/org-settings'
import { FakeApiServer } from '../test-support/fake-api'
import { coreFixtures, FAKE_IDS } from '../test-support/fixtures/core'
import { ComputerModel } from './computer-model'
import { SkillsModel } from './skills-model'
import { OrgModel } from './org-model'
import { savedSkillsChoice, skillsDraft } from './skills-trust'
import { valueOf } from './store'
import {
  flushMicrotasks,
  HeldRequests,
  ManualDelay,
  requestLines,
  testServices,
} from './test-kit'

const settingsPath = orgSettingsPaths.settings(FAKE_IDS.org)
const skillsPath = orgSettingsPaths.skills(FAKE_IDS.org)
const saved = coreFixtures().settings.settings
const changed = { ...saved, skillsRepository: 'acme/new-skills' }
/** The draft of an admin who typed acme/new-skills in place of the saved repository. */
const newRepository = skillsDraft(
  { repository: 'acme/new-skills', rulesFile: '', trusted: false },
  savedSkillsChoice(saved),
)
const oldSkills = {
  repository: 'acme/agent-skills',
  skills: ['old-skill'],
  notice: null,
  clashes: [],
}
const newSkills = {
  ...oldSkills,
  repository: 'acme/new-skills',
  skills: ['new-skill'],
}

function reads(server: FakeApiServer, path: string): number {
  return requestLines(server).filter((line) => line === `GET ${path}`).length
}

async function openTab(holdSettings = false) {
  const server = new FakeApiServer()
  server.json('GET', skillsPath, oldSkills)
  const held = new HeldRequests(server)
  const org = new OrgModel(
    testServices(server, { fetch: held.fetch }),
    FAKE_IDS.org,
  )
  const open = () => {
    const model = new SkillsModel(org)
    onTestFinished(() => model.stop())
    model.start()
    return model
  }
  if (holdSettings) held.holdAnswer('GET', settingsPath)
  const model = open()
  await flushMicrotasks()
  /** A save of the startup script, as the Cloud computer tab sends it. */
  const saveScript = (script: string) =>
    new ComputerModel(org, new ManualDelay().delay).saveScript(
      'startupScript',
      script,
    )
  return { server, held, model, open, saveScript }
}

test('a reopened tab follows the repository saved by its closed tab', async () => {
  const { server, held, model, open } = await openTab()
  held.hold('PATCH', settingsPath)
  const saving = model.saveSkillsRepository(newRepository)
  model.stop()
  const reopened = open()
  await flushMicrotasks()
  const before = reads(server, skillsPath)
  server.json('PATCH', settingsPath, { settings: changed })
  server.json('GET', skillsPath, newSkills)
  held.release('PATCH', settingsPath)
  await saving
  await flushMicrotasks()
  expect({
    repository: valueOf(reopened.settings.get())?.skillsRepository,
    skills: reopened.skills.get(),
    before,
    after: reads(server, skillsPath),
  }).toEqual({
    repository: 'acme/new-skills',
    skills: { state: 'ready', value: newSkills },
    before: 2,
    after: 3,
  })
})

test('a settings save of another tab refreshes a repository changed by another admin and hides the old list', async () => {
  const { server, held, model, saveScript } = await openTab()
  server.json('PATCH', settingsPath, {
    settings: { ...changed, startupScript: 'npm run dev' },
  })
  server.json('GET', skillsPath, newSkills)
  held.holdAnswer('GET', skillsPath)
  await saveScript('npm run dev')
  await flushMicrotasks()
  const waiting = model.skills.get()
  held.release('GET', skillsPath)
  await flushMicrotasks()
  expect({
    waiting,
    skills: model.skills.get(),
    lookups: reads(server, skillsPath),
  }).toEqual({
    waiting: { state: 'loading' },
    skills: { state: 'ready', value: newSkills },
    lookups: 2,
  })
})

test('a settings save of another tab that brings a rules file saved by another admin hides the old list and looks the skills up again', async () => {
  const { server, held, model, saveScript } = await openTab()
  const rulesFile = {
    ...oldSkills,
    hasDefaultRulesFile: true,
    rulesFile: { path: 'global/AGENT.md', kind: 'missing' as const },
  }
  server.json('PATCH', settingsPath, {
    settings: {
      ...saved,
      skillsRulesFile: 'global/AGENT.md',
      startupScript: 'npm run dev',
    },
  })
  server.json('GET', skillsPath, rulesFile)
  held.holdAnswer('GET', skillsPath)
  await saveScript('npm run dev')
  await flushMicrotasks()
  const waiting = model.skills.get()
  held.release('GET', skillsPath)
  await flushMicrotasks()
  expect({
    waiting,
    skills: model.skills.get(),
    lookups: reads(server, skillsPath),
  }).toEqual({
    waiting: { state: 'loading' },
    skills: { state: 'ready', value: rulesFile },
    lookups: 2,
  })
})

test('a lookup newer than settings stays hidden until one settings reread reconciles it', async () => {
  const { server, held, model } = await openTab()
  server.json('GET', skillsPath, newSkills)
  server.json('GET', settingsPath, { settings: changed })
  held.hold('GET', settingsPath)
  const reading = model.loadSkills()
  await flushMicrotasks()
  const waiting = model.skills.get()
  held.release('GET', settingsPath)
  await reading
  await flushMicrotasks()
  expect({
    waiting,
    repository: valueOf(model.settings.get())?.skillsRepository,
    skills: model.skills.get(),
    settingsReads: reads(server, settingsPath),
  }).toEqual({
    waiting: { state: 'loading' },
    repository: 'acme/new-skills',
    skills: { state: 'ready', value: newSkills },
    settingsReads: 2,
  })
})

test('a lookup that arrives first reconciles an older initial settings answer once', async () => {
  const { server, held, model } = await openTab(true)
  server.json('GET', skillsPath, newSkills)
  await model.loadSkills()
  const waiting = model.skills.get()
  server.json('GET', settingsPath, { settings: changed })
  held.release('GET', settingsPath)
  await flushMicrotasks()
  expect({
    waiting,
    skills: model.skills.get(),
    settingsReads: reads(server, settingsPath),
  }).toEqual({
    waiting: { state: 'loading' },
    skills: { state: 'ready', value: newSkills },
    settingsReads: 2,
  })
})

test('a mismatch that a settings reread cannot reconcile does not read in a loop', async () => {
  const { server, model } = await openTab()
  server.json('GET', skillsPath, newSkills)
  await model.loadSkills()
  await flushMicrotasks()
  expect({
    skills: model.skills.get(),
    settingsReads: reads(server, settingsPath),
    lookups: reads(server, skillsPath),
  }).toEqual({
    skills: { state: 'loading' },
    settingsReads: 2,
    lookups: 2,
  })
})

test('an older lookup cannot replace the lookup after a repository save', async () => {
  const { server, held, model } = await openTab()
  held.holdAnswer('GET', skillsPath)
  const reading = model.loadSkills()
  await flushMicrotasks()
  server.json('PATCH', settingsPath, { settings: changed })
  server.json('GET', skillsPath, newSkills)
  await model.saveSkillsRepository(newRepository)
  await flushMicrotasks()
  held.release('GET', skillsPath)
  await reading
  expect({
    skills: model.skills.get(),
    lookups: reads(server, skillsPath),
  }).toEqual({
    skills: { state: 'ready', value: newSkills },
    lookups: 3,
  })
})
