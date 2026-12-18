import type {
  OrgSettings,
  SkillsRepositoryLookupResponse,
} from '../shared/org-settings'
import type { OrgModel } from './org-model'
import { writeOrgSettings } from './org-settings-write'
import { SkillsLookup } from './skills-lookup'
import { skillsChoiceWrite, type SkillsDraft } from './skills-trust'
import type { Loadable, Readable } from './store'

/**
 * The Skills tab: the saved skills repository of the org, with its rules
 * file and its trust choice, and what the lookup of the repository found
 * on GitHub.
 */
export class SkillsModel {
  readonly settings: Readable<Loadable<OrgSettings>>
  /**
   * What the lookup of the saved skills repository found on GitHub. Each
   * opening of the tab looks it up again, because nothing stores the list.
   */
  readonly skills: Readable<Loadable<SkillsRepositoryLookupResponse>>
  private readonly org: OrgModel
  private readonly lookup: SkillsLookup
  /** `stop` counts one up, so an older request knows that its tab closed. */
  private generation = 0
  private following: (() => void) | null = null

  constructor(org: OrgModel) {
    this.org = org
    this.settings = org.resources.settings.store
    this.lookup = new SkillsLookup(
      org.services.api,
      org.orgId,
      org.resources.settings,
    )
    this.skills = this.lookup.store
  }

  /**
   * The tab shows. It reads the settings and looks up the skills
   * repository, and it looks the repository up again after each change of
   * the saved repository or rules file until `stop`.
   */
  start(): void {
    this.following?.()
    const run = this.generation
    this.following = this.lookup.follow(() => run === this.generation)
    void this.load()
    void this.loadSkills()
  }

  /**
   * Reads the settings. An answer after `stop` changes nothing, and so does
   * the answer of a read that started before a save answered. A failure
   * keeps the settings that show.
   */
  load(): Promise<void> {
    const run = this.generation
    return this.org.resources.settings.read(() => run === this.generation)
  }

  /**
   * Looks up the skills of the saved skills repository on GitHub, such as
   * for Try again. A failed lookup never stops the settings. An answer
   * after `stop` changes nothing.
   */
  loadSkills(): Promise<void> {
    const run = this.generation
    return this.lookup.read(() => run === this.generation)
  }

  /**
   * Saves the skills repository as the admin typed it, in one write with
   * the rules file and the trust choice that the draft records as edited,
   * as `skillsChoiceWrite` says. While the write names the repository that
   * the Worker holds, the Worker keeps each other value, also a value that
   * another admin saved after this tab read the settings. A write of
   * another repository clears the saved path and trust. A grant names the
   * repository of the same write, so it never trusts another repository.
   * The Worker stores a link from GitHub as owner/name, empty text removes
   * the repository, and the answer gives the choice that took effect. The
   * list belongs to the saved repository, so after the save the list of the
   * old repository goes, and the lookup runs again while the tab shows.
   */
  async saveSkillsRepository(draft: SkillsDraft): Promise<void> {
    const run = this.generation
    await writeOrgSettings(this.org, skillsChoiceWrite(draft))
    if (run !== this.generation) return
    this.lookup.afterSave(() => run === this.generation)
  }

  /**
   * Stops the lookups. A request that still runs when the tab closes finds
   * a newer generation, so its answer changes nothing.
   */
  stop(): void {
    this.generation += 1
    this.following?.()
    this.following = null
  }
}
