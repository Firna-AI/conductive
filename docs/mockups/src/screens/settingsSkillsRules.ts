import type { SkillsRules } from '../components/settings/SkillsRulesFile'
import { misspelledRulesFile, skillsRulesFile } from '../fixtures/computer'
import type { OrgSettingsState } from './orgSettingsState'
import { namesRepository, skillsDraft } from './settingsSkills'

/**
 * The part of the state of the org settings that the Rules file field of
 * the Skills section shows. `orgSettingsState.ts` adds it to the state of
 * the screen.
 */
export const skillsRulesProperties = {
  /**
   * The rules file of acme/agent-skills, whose file tree holds
   * global/AGENTS.md: that path saved, as an admin saves it, or no path,
   * so that the empty field suggests it. `filled` is that path in the
   * field after Use this file, not saved yet. `not-found` saves
   * global/AGENT.md, which the tree does not hold, and `large` saves
   * global/AGENTS.md after it grew over 32 KB. A member sees the saved
   * path. Only acme/agent-skills with its skills has a rules file: the
   * other states of the repository save no path, and suggest none.
   */
  skillsRules: {
    enum: ['saved', 'suggested', 'filled', 'not-found', 'large'],
  },
} as const

export const skillsRulesKeys = ['skillsRules'] as const

/** global/AGENTS.md of acme/agent-skills saved, which the lookup finds. */
export const skillsRulesDefaults = { skillsRules: 'saved' } as const

/** The `global/AGENTS.md` that the lookup finds in acme/agent-skills. */
const suggestion = skillsRulesFile

/** The rules file of acme/agent-skills in each state of the field. */
const acmeRules: Readonly<
  Record<OrgSettingsState['skillsRules'], SkillsRules>
> = {
  saved: { saved: skillsRulesFile, lookup: { path: 'found', suggestion } },
  suggested: { saved: '', lookup: { suggestion } },
  filled: { saved: '', draft: skillsRulesFile, lookup: { suggestion } },
  'not-found': {
    saved: misspelledRulesFile,
    lookup: { path: 'missing', suggestion },
  },
  large: { saved: skillsRulesFile, lookup: { path: 'large', suggestion } },
}

/**
 * The rules file of the Skills section, while it names a repository. A
 * member and a suspended org see the saved path, and no draft. Another
 * repository in the field of an admin clears the path of the draft, and
 * the lookup of the saved repository then suggests nothing for it.
 */
export function skillsRules(
  state: OrgSettingsState,
  readOnly: boolean,
): SkillsRules | undefined {
  if (!namesRepository(state, readOnly)) return undefined
  const rules: SkillsRules =
    state.skills === 'chosen' ? acmeRules[state.skillsRules] : { saved: '' }
  if (readOnly) {
    return rules.lookup
      ? { saved: rules.saved, lookup: rules.lookup }
      : { saved: rules.saved }
  }
  return skillsDraft(state) === undefined ? rules : { ...rules, draft: '' }
}
