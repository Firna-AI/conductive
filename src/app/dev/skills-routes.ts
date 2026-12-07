import {
  agentSkills,
  cutTreeSkills,
  misspelledRulesFile,
  misspelledSkillsRepository,
  skillsRepository,
  skillsRulesFile,
} from '../../../docs/mockups/src/fixtures/computer'
import {
  orgSettingsPaths,
  type OrgSettings,
  type SkillsRepositoryLookupResponse,
  type SkillsRulesFileLookup,
  type UpdateOrgSettingsRequest,
} from '../../shared/org-settings'
import {
  DEFAULT_SKILLS_RULES_FILE,
  normalizeSkillsRulesFile,
  savedSkillsRepositorySettings,
} from '../../shared/skills-repository-settings'
import { FAKE_IDS } from '../../test-support/fixtures/core'
import { requireOrg, type DevBackend } from './backend'
import type { DevOptions } from './options'
import { ID, json, RouteError, type Route } from './router'
import type { DevState } from './state'

/** The options of the dev fake that choose the skills of Acme. */
type DevSkillsOptions = Pick<
  DevOptions,
  'skills' | 'skillsTrusted' | 'skillsRules'
>

/** The skills fields of the settings, and of a save of them. */
type SkillsSettings = Pick<
  OrgSettings,
  'skillsRepository' | 'trustedSkillsRepository' | 'skillsRulesFile'
>
type SkillsSave = Pick<
  UpdateOrgSettingsRequest,
  'skillsRepository' | 'trustedSkillsRepository' | 'skillsRulesFile'
>

/**
 * The skills settings after a save, by the rules of the Worker: the shared
 * rule of the repository and its trust grant, then the rules file. Another
 * repository, compared without letter case, clears the saved path, and a
 * path in the same save becomes the path of the new repository. A save
 * without a path keeps the saved one, and a save that leaves no repository
 * keeps none.
 */
export function savedSkillsSettings(
  current: SkillsSettings,
  save: SkillsSave,
): Required<SkillsSettings> {
  const saved = savedSkillsRepositorySettings(current, save)
  const replaced =
    saved.skillsRepository.toLowerCase() !==
    (current.skillsRepository ?? '').toLowerCase()
  const kept = replaced ? '' : (current.skillsRulesFile ?? '')
  return {
    ...saved,
    skillsRulesFile:
      save.skillsRulesFile === undefined || saved.skillsRepository === ''
        ? kept
        : normalizeSkillsRulesFile(save.skillsRulesFile),
  }
}

/** The path of the rules file of Acme that `?skillsRules` saves. */
function seededRulesFile(rules: DevSkillsOptions['skillsRules']): string {
  switch (rules) {
    case 'saved':
    case 'large':
      return skillsRulesFile
    case 'not-found':
      return misspelledRulesFile
    case null:
      return ''
  }
}

/**
 * Saves the skills repository of Acme that `?skills` chooses: none, the
 * misspelled acme/agent-skils, or else acme/agent-skills. With `trusted`,
 * from `?skillsTrust=trusted`, Acme trusts a saved repository, as the
 * shared save rule stores it. `?skillsRules` saves the path of a rules
 * file of a saved repository, and else Acme has none, as every org starts.
 */
export function seedSkills(state: DevState, options: DevSkillsOptions): void {
  const acme = state.orgs.find((org) => org.org.id === FAKE_IDS.org)
  if (!acme) return
  const repository =
    options.skills === 'none'
      ? ''
      : options.skills === 'not-found'
        ? misspelledSkillsRepository
        : skillsRepository
  acme.settings = {
    ...acme.settings,
    ...savedSkillsSettings(
      { ...acme.settings, skillsRulesFile: '' },
      {
        skillsRepository: repository,
        trustedSkillsRepository: options.skillsTrusted ? repository : '',
        skillsRulesFile: seededRulesFile(options.skillsRules),
      },
    ),
  }
}

/**
 * The file tree that the fake lookup reads: it holds `global/AGENTS.md`,
 * which grows over 32 KiB with `?skillsRules=large`, and no other file at
 * a path that an admin saves. So a saved path gives what the Worker finds
 * at it: the file with its size, or no file.
 */
function rulesFileOf(
  path: string,
  rules: DevSkillsOptions['skillsRules'],
): SkillsRulesFileLookup {
  if (path !== DEFAULT_SKILLS_RULES_FILE) return { path, kind: 'missing' }
  return { path, kind: 'file', sizeBytes: rules === 'large' ? 41_216 : 6_144 }
}

/**
 * The lookup of the saved repository, as the Worker answers it from
 * GitHub. The fake knows only acme/agent-skills, so it finds no other
 * repository. `skills` gives each other answer for any saved repository,
 * also the refusal of an expired GitHub sign-in. An answer that read the
 * whole tree also says whether it holds `global/AGENTS.md`, and what it
 * holds at the saved path. A cut tree says neither, as in the Worker.
 */
function lookup(settings: SkillsSettings, options: DevSkillsOptions): Response {
  const repository = settings.skillsRepository ?? ''
  const path = settings.skillsRulesFile ?? ''
  const reply = (fields: Partial<SkillsRepositoryLookupResponse>) =>
    json({
      repository,
      skills: [],
      notice: null,
      clashes: [],
      ...fields,
    } satisfies SkillsRepositoryLookupResponse)
  const wholeTree = {
    hasDefaultRulesFile: true,
    ...(path === ''
      ? {}
      : { rulesFile: rulesFileOf(path, options.skillsRules) }),
  }
  if (repository === '') return reply({})
  switch (options.skills) {
    case 'private':
      return reply({ notice: 'private' })
    case 'without-skills':
      return reply({ notice: 'no-skills', ...wholeTree })
    case 'incomplete':
      return reply({ skills: cutTreeSkills, notice: 'incomplete' })
    case 'lookup-failed':
      return reply({ notice: 'failed' })
    case 'expired':
      throw new RouteError(
        401,
        'github_reconnect_required',
        'GitHub access expired. Sign in with GitHub again.',
      )
    default:
      return repository === skillsRepository
        ? reply({ skills: agentSkills, ...wholeTree })
        : reply({ notice: 'not-found' })
  }
}

/** The lookup of the skills repository of an org, which the Skills section shows. */
export function skillsRoutes(
  backend: DevBackend,
  options: DevSkillsOptions,
): Route[] {
  return [
    {
      method: 'GET',
      path: orgSettingsPaths.skills(ID.org),
      answer: ({ params }) => {
        const org = requireOrg(backend.state, params.org)
        return lookup(org.settings, options)
      },
    },
  ]
}
