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
 * is on. An admin edits them in one draft, and Save repository saves them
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
 * The draft of the Skills section: the choice that it shows, and the
 * record of the values that the admin changed. Save repository sends only
 * these values with the text of the Repository field, so a save never
 * brings back or clears a path or a trust choice that another admin saved.
 * A value records a change only while it differs from the value that its
 * control shows untouched, as `untouchedSkillsChoice` gives it. So, for
 * another repository, an empty Rules file field and a switch that is off
 * record no change.
 */
export interface SkillsDraft extends SkillsChoice {
  edited: {
    /**
     * The path differs from the saved path, or, while the field names
     * another repository, the field has text.
     */
    rulesFile: boolean
    /**
     * The trust choice differs from the saved choice, or, while the field
     * names another repository, the switch is on. Each edit of the text
     * turns the switch off, so after such an edit, the switch of a trusted
     * saved repository records a change.
     */
    trusted: boolean
  }
}

/**
 * Whether two choices are the same, without regard to the record of a
 * draft. Save repository stays off while the draft is the same as the
 * saved choice.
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
 * What the Rules file field and the switch show for the text of the
 * Repository field while the admin leaves them untouched: the saved path
 * and the saved trust choice while the text names the saved repository.
 * Another repository starts without a rules file and untrusted.
 */
function untouchedSkillsChoice(
  text: string,
  saved: SkillsChoice,
): Omit<SkillsChoice, 'repository'> {
  return replacesSkillsRepository(text, saved.repository)
    ? { rulesFile: '', trusted: false }
    : { rulesFile: saved.rulesFile, trusted: saved.trusted }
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
    : untouchedSkillsChoice(text, saved).rulesFile
  return { repository: text, rulesFile, trusted: false }
}

/**
 * The draft of a choice, with the record of each value that differs from
 * its untouched value, as `SkillsDraft` says. The draft of the saved
 * choice records no edit.
 */
export function skillsDraft(
  choice: SkillsChoice,
  saved: SkillsChoice,
): SkillsDraft {
  const untouched = untouchedSkillsChoice(choice.repository, saved)
  return {
    repository: choice.repository,
    rulesFile: choice.rulesFile,
    trusted: choice.trusted,
    edited: {
      rulesFile: choice.rulesFile !== untouched.rulesFile,
      trusted: choice.trusted !== untouched.trusted,
    },
  }
}

/**
 * The choice of a draft with the text `repository`: each value that the
 * admin changed stays, and each other value shows its untouched value for
 * `saved`.
 */
function keptSkillsChoice(
  draft: SkillsDraft,
  repository: string,
  saved: SkillsChoice,
): SkillsChoice {
  const untouched = untouchedSkillsChoice(repository, saved)
  return {
    repository,
    rulesFile: draft.edited.rulesFile ? draft.rulesFile : untouched.rulesFile,
    trusted: draft.edited.trusted ? draft.trusted : untouched.trusted,
  }
}

/**
 * The draft after the saved choice changed from `before` to `saved`, such
 * as after the save of another section brought the save of another admin.
 * Each value that the admin changed stays, also while its save waits.
 *
 * - A draft that names another repository than `before` keeps its text,
 *   because the admin typed that repository. When `saved` names the same
 *   repository, each value that the admin did not change takes its saved
 *   value. Until then, the draft stays.
 * - Any other draft without a change takes the newer saved choice.
 * - While the draft and both saved choices name the same repository, each
 *   value that the admin did not change takes the newer saved value, also
 *   the text of the field.
 * - When the newer choice names another repository, a draft with a change
 *   keeps its repository, which is now a new one: its path and its trust
 *   choice stay only where the admin changed them, so no value of the old
 *   saved choice goes out with it.
 */
export function followSkillsDraft(
  draft: SkillsDraft,
  before: SkillsChoice,
  saved: SkillsChoice,
): SkillsDraft {
  if (replacesSkillsRepository(draft.repository, before.repository)) {
    return replacesSkillsRepository(draft.repository, saved.repository)
      ? draft
      : skillsDraft(keptSkillsChoice(draft, draft.repository, saved), saved)
  }
  if (sameSkillsChoice(draft, before)) return skillsDraft(saved, saved)
  const followsText =
    draft.repository === before.repository &&
    !replacesSkillsRepository(saved.repository, before.repository)
  const repository = followsText ? saved.repository : draft.repository
  return skillsDraft(keptSkillsChoice(draft, repository, saved), saved)
}

/**
 * The draft after its save of `sent` succeeded, where `saved` is the
 * newest saved choice. A draft that still equals what went out takes the
 * saved choice. While the draft keeps the text that went out and names the
 * saved repository, each other value that still equals what went out takes
 * the saved value, and each value changed during the save stays. Any other
 * draft stays, so no saved value of one repository joins the text of
 * another.
 */
export function settleSkillsDraft(
  draft: SkillsDraft,
  saved: SkillsChoice,
  sent: SkillsChoice,
): SkillsDraft {
  if (sameSkillsChoice(draft, sent)) return skillsDraft(saved, saved)
  if (
    draft.repository !== sent.repository ||
    replacesSkillsRepository(draft.repository, saved.repository)
  ) {
    return draft
  }
  const settled = {
    repository: saved.repository,
    rulesFile:
      draft.rulesFile === sent.rulesFile ? saved.rulesFile : draft.rulesFile,
    trusted: draft.trusted === sent.trusted ? saved.trusted : draft.trusted,
  }
  return skillsDraft(settled, saved)
}

/**
 * The write of Save repository. It sends the text of the field as typed,
 * and only the values that the draft records as edited: the path of the
 * Rules file field, and a trust grant that names the same text, or empty
 * text while the switch is off. So the write of another repository sends
 * a path only while the field has text, and a grant only while the switch
 * is on. The Worker keeps each value that the write does not send, while
 * the write names the repository that the Worker holds, also the values of
 * another admin's save of it. The Worker clears both values when the write
 * names another repository, as
 * [Save](../../docs/protocol/org-skills-rules-file.md#save) says.
 */
export function skillsChoiceWrite(
  draft: SkillsDraft,
): UpdateOrgSettingsRequest {
  const write: UpdateOrgSettingsRequest = {
    skillsRepository: draft.repository,
  }
  if (draft.edited.rulesFile) write.skillsRulesFile = draft.rulesFile
  if (draft.edited.trusted) {
    write.trustedSkillsRepository = draft.trusted ? draft.repository : ''
  }
  return write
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
