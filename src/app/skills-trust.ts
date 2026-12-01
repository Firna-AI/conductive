import type {
  OrgSettings,
  UpdateOrgSettingsRequest,
} from '../shared/org-settings'
import {
  isSkillsRepository,
  normalizeSkillsRepository,
} from '../shared/skill-folders'
import { effectiveTrustedSkillsRepository } from '../shared/skills-repository-settings'

/**
 * The skills repository of an org with its rules file and its trust
 * choice, as one value: the text of the Repository field, the text of the
 * Rules file field, and whether the switch "Trust this skills repository"
 * is on. An admin edits them in one draft, and Save repository sends them
 * in one write, as [Save](../../docs/protocol/org-skills-trust.md#save)
 * and [the save of a rules file](../../docs/protocol/org-skills-rules-file.md#save)
 * say.
 */
export interface SkillsChoice {
  repository: string
  /** A path in the repository, or empty text for no rules file. */
  rulesFile: string
  trusted: boolean
}

/**
 * Whether two choices are the same. The draft compares them as one value,
 * so a newer saved value never pairs the trust or the rules file of one
 * repository with the text of another.
 */
export function sameSkillsChoice(a: SkillsChoice, b: SkillsChoice): boolean {
  return (
    a.repository === b.repository &&
    a.rulesFile === b.rulesFile &&
    a.trusted === b.trusted
  )
}

/**
 * The saved choice: the saved repository, or empty text, its saved rules
 * file, and whether the saved trusted repository names it. Trust holds
 * only while both name the same valid repository, without regard to letter
 * case. A reply without a trusted repository, such as one of an older
 * Worker, is untrusted.
 */
export function savedSkillsChoice(settings: OrgSettings): SkillsChoice {
  const repository = settings.skillsRepository ?? ''
  const trusted = effectiveTrustedSkillsRepository(
    repository,
    settings.trustedSkillsRepository ?? '',
  )
  return {
    repository,
    rulesFile: savedSkillsRulesFile(settings),
    trusted: trusted !== '',
  }
}

/**
 * The saved path of the rules file, or empty text for none. Saved text that
 * names no repository has no rules file, also with a saved path. A reply
 * without a path, such as one of an older Worker, has none either.
 */
export function savedSkillsRulesFile(settings: OrgSettings): string {
  return namesSkillsRepository(settings.skillsRepository ?? '')
    ? (settings.skillsRulesFile ?? '')
    : ''
}

/**
 * Whether text names a repository: owner/name, or a link from GitHub that
 * Save stores as owner/name. Only such text has a rules file and a trust
 * choice, so their controls show only for it.
 */
export function namesSkillsRepository(text: string): boolean {
  return isSkillsRepository(normalizeSkillsRepository(text))
}

/**
 * Whether the text of the field names another repository than the saved
 * one, so its hints say that a new repository starts untrusted and without
 * a rules file. Names match without regard to letter case, as on GitHub.
 */
export function replacesSkillsRepository(text: string, saved: string): boolean {
  return normalizeSkillsRepository(text).toLowerCase() !== saved.toLowerCase()
}

/**
 * The draft after an edit of the Repository field. Each edit turns the
 * switch off, so trust never passes to another repository. The Rules file
 * field keeps its text while the field names the same repository, such as
 * after a pasted link of it. Another repository starts without a rules
 * file, so the field empties, and the saved repository gets its saved path
 * back.
 */
export function withSkillsRepository(
  draft: SkillsChoice,
  text: string,
  saved: SkillsChoice,
): SkillsChoice {
  const sameRepository = !replacesSkillsRepository(
    text,
    normalizeSkillsRepository(draft.repository),
  )
  const rulesFile = sameRepository
    ? draft.rulesFile
    : replacesSkillsRepository(text, saved.repository)
      ? ''
      : saved.rulesFile
  return { repository: text, rulesFile, trusted: false }
}

/**
 * The write of Save repository. It sends the text of the field as typed,
 * and a trust grant that names the same text, or empty text while the
 * switch is off. It sends the path of the Rules file field only when it
 * differs from the saved path, or when the field names another repository,
 * because the Worker clears the path of a replaced repository unless the
 * same write sends one. Else the Worker keeps the saved path, also for a
 * link to the same repository. Without a saved choice, the write sends the
 * path too.
 */
export function skillsChoiceWrite(
  choice: SkillsChoice,
  saved: SkillsChoice | undefined,
): UpdateOrgSettingsRequest {
  const write = {
    skillsRepository: choice.repository,
    trustedSkillsRepository: choice.trusted ? choice.repository : '',
  }
  const sendsPath =
    saved === undefined ||
    choice.rulesFile !== saved.rulesFile ||
    replacesSkillsRepository(choice.repository, saved.repository)
  return sendsPath ? { ...write, skillsRulesFile: choice.rulesFile } : write
}

/**
 * The saved trust choice of a read-only Skills section, or `undefined`
 * when the saved text names no repository, which has no choice and no
 * Trust row.
 */
export function savedSkillsTrust(settings: OrgSettings): boolean | undefined {
  const saved = savedSkillsChoice(settings)
  return namesSkillsRepository(saved.repository) ? saved.trusted : undefined
}
