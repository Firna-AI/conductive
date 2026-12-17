import { useEffect, useState } from 'react'
import { mayChangeSettings } from '../../app/permissions'
import { SkillsModel } from '../../app/skills-model'
import {
  savedSkillsChoice,
  savedSkillsRulesFile,
  savedSkillsTrust,
} from '../../app/skills-trust'
import { useStore, type Loadable } from '../../app/store'
import type { Resource } from '../../members/useResource'
import { SkillsSection as MemberSkillsSection } from '../../members/SkillsSection'
import { ViewportScope } from '../../members/ui/controls'
import type { SkillsRepositoryLookupResponse } from '../../shared/org-settings'
import type { OrgSummary } from '../../shared/orgs'
import { useOrgAccess, useOrgModel } from '../context'
import { Loaded } from './LoadState'
import { useMembersViewport } from './members-api'
import { SkillsSection } from './SkillsSection'

/**
 * The lookup of the skills as the members UI takes it: a failed request
 * gives the message of the API, such as an expired GitHub sign-in.
 */
function skillsOf(
  lookup: Loadable<SkillsRepositoryLookupResponse>,
): Resource<SkillsRepositoryLookupResponse> {
  switch (lookup.state) {
    case 'loading':
      return { status: 'loading' }
    case 'failed':
      return { status: 'failed', message: lookup.error.message }
    case 'ready':
      return { status: 'ready', value: lookup.value }
  }
}

/**
 * The Skills tab of a member who is not an admin, and of everyone in a
 * suspended org: the read-only section of the members UI, with the saved
 * settings and the lookup of the model. Its one button is Try again of a
 * lookup of the skills that did not load, which anyone can use.
 */
function MemberSkills(props: { model: SkillsModel; suspended: boolean }) {
  const { model } = props
  const settings = useStore(model.settings)
  const skills = useStore(model.skills)
  const viewport = useMembersViewport()
  return (
    <ViewportScope viewport={viewport}>
      <Loaded
        failure="The skills repository did not load"
        retry={() => model.load()}
        value={settings}
      >
        {(saved) => (
          <MemberSkillsSection
            lookup={skillsOf(skills)}
            onRetry={() => void model.loadSkills()}
            repository={saved.skillsRepository ?? ''}
            rulesFile={savedSkillsRulesFile(saved)}
            suspended={props.suspended}
            trusted={savedSkillsTrust(saved)}
          />
        )}
      </Loaded>
    </ViewportScope>
  )
}

/**
 * The Skills tab of an admin, as the model holds it: the section with its
 * field, switch, and Save repository, which only an admin changes (skills
 * decision 2 A), and nobody in a suspended org.
 */
export function SkillsSettings(props: { model: SkillsModel }) {
  const { model } = props
  const settings = useStore(model.settings)
  return (
    <Loaded
      failure="The skills repository did not load"
      retry={() => model.load()}
      value={settings}
    >
      {(value) => (
        <SkillsSection model={model} saved={savedSkillsChoice(value)} />
      )}
    </Loaded>
  )
}

/**
 * The Skills tab: the skills repository of the org, its rules file, its
 * trust choice, and the skills that the lookup found. It keeps one skills
 * model while it shows, which reads the settings and looks up the
 * repository, and stops on unmount. An admin gets `SkillsSettings`. A
 * member who is not an admin, and everyone in a suspended org, get the
 * read-only section of the members UI.
 */
export function SkillsTab(props: { org: OrgSummary }) {
  const access = useOrgAccess(props.org)
  const org = useOrgModel(props.org.id)
  const [model] = useState(() => new SkillsModel(org))
  useEffect(() => {
    model.start()
    return () => model.stop()
  }, [model])
  if (mayChangeSettings(access)) return <SkillsSettings model={model} />
  return <MemberSkills model={model} suspended={access.suspended} />
}
