import { savedSkillsRulesFile, savedSkillsTrust } from '../app/skills-trust'
import type {
  OrgSettings,
  SkillsRepositoryLookupResponse,
} from '../shared/org-settings'
import { SkillsSection } from './SkillsSection'
import type { Resource } from './useResource'
import { ViewportScope, type Viewport } from './ui/controls'

/**
 * The Skills tab of a member who is not an admin, and of everyone in a
 * suspended org, from data that the caller gives: the saved skills
 * repository of `settings`, with its saved rules file and trust choice,
 * and what its lookup found. It holds no state and loads nothing. Mount it
 * in the page column of the org settings.
 */
export function MemberSkillsView(props: {
  settings: OrgSettings
  /**
   * What the lookup of the saved skills repository found on GitHub, while
   * it loads, or the message of a request that failed.
   */
  lookup: Resource<SkillsRepositoryLookupResponse>
  /** Try again of a lookup of the skills that did not load. */
  onRetry: () => void
  viewport: Viewport
  /** The org is suspended, so nothing in it changes, also for an admin. */
  suspended?: boolean
}) {
  const { settings } = props
  return (
    <ViewportScope viewport={props.viewport}>
      <SkillsSection
        lookup={props.lookup}
        onRetry={props.onRetry}
        repository={settings.skillsRepository ?? ''}
        rulesFile={savedSkillsRulesFile(settings)}
        suspended={props.suspended === true}
        trusted={savedSkillsTrust(settings)}
      />
    </ViewportScope>
  )
}
