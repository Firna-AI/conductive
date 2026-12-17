import { useCallback, useEffect, useRef } from 'react'
import { savedSkillsRulesFile, savedSkillsTrust } from '../app/skills-trust'
import type { SkillsRepositoryLookupResponse } from '../shared/org-settings'
import type { MembersApi } from './api/client'
import { SkillsSection } from './SkillsSection'
import { useResource } from './useResource'
import { ViewportScope, type Viewport } from './ui/controls'
import { Loading, LoadFailure } from './ui/Loading'

/**
 * The Skills tab of a member who is not an admin, with its data read at
 * opening from the API: the saved skills repository with its rules file
 * and trust choice, and the skills that its lookup found. The lookup of
 * the skills loads on its own, so a lookup that fails never keeps the tab
 * from showing. A lookup for another repository stays hidden and rereads
 * the settings once. Mount it in the page column of the org settings.
 */
export function MemberSkillsTab(props: {
  api: MembersApi
  org: { id: string }
  viewport: Viewport
  suspended?: boolean
}) {
  const { api, org } = props
  const load = useCallback(() => api.settings(org.id), [api, org.id])
  const lookup = useCallback(() => api.skills(org.id), [api, org.id])
  const { state, retry } = useResource(load)
  const { state: skills, retry: retrySkills } = useResource(lookup)
  const seen = useRef<{
    repository?: string
    reconciled?: SkillsRepositoryLookupResponse
  }>({})
  useEffect(() => {
    if (state.status !== 'ready') return
    const repository = state.value.skillsRepository ?? ''
    const previous = seen.current.repository
    seen.current.repository = repository
    if (previous !== undefined && previous !== repository) {
      retrySkills()
    } else if (
      skills.status === 'ready' &&
      skills.value.repository !== repository &&
      seen.current.reconciled !== skills.value
    ) {
      seen.current.reconciled = skills.value
      retry()
    }
  }, [state, skills, retrySkills, retry])
  if (state.status !== 'ready') {
    return (
      <ViewportScope viewport={props.viewport}>
        {state.status === 'loading' ? (
          <Loading label="Loading the skills repository" />
        ) : (
          <LoadFailure
            message={state.message}
            onRetry={retry}
            title="The skills repository did not load"
          />
        )}
      </ViewportScope>
    )
  }
  const settings = state.value
  const shownSkills =
    skills.status === 'ready' &&
    skills.value.repository !== (settings.skillsRepository ?? '')
      ? { status: 'loading' as const }
      : skills
  return (
    <ViewportScope viewport={props.viewport}>
      <SkillsSection
        lookup={shownSkills}
        onRetry={retrySkills}
        repository={settings.skillsRepository ?? ''}
        rulesFile={savedSkillsRulesFile(settings)}
        suspended={props.suspended === true}
        trusted={savedSkillsTrust(settings)}
      />
    </ViewportScope>
  )
}
