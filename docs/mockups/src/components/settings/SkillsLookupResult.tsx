import type { IconKey } from '../../entries/components/common/icons'
import { inlineText } from '../../entries/components/common/InlineText.mockup'
import { loadFailure } from '../../entries/components/common/LoadFailure.mockup'
import { notice } from '../../entries/components/common/Notice.mockup'
import { skillList } from '../../entries/components/settings/SkillList.mockup'
import { rulesFileNotice } from '../../entries/components/settings/SkillsRulesFile.mockup'
import {
  type NoSkillsCause,
  type SkillsLookup,
  skillsCopy as copy,
  skillsNoticeText,
  type SkillsViewer,
} from '../../../../../src/ui/components/settings/skillsCopy'
import { rulesFileCause, type SkillsRules } from './skillsRules'
import { defined } from '../../defined'

/** The icon of each notice of a repository that gives no skills. */
const noSkillsIcons: Readonly<Record<NoSkillsCause, IconKey>> = {
  private: 'lock',
  'not-found': 'search-x',
  'without-skills': 'folder-search',
}

/**
 * The notice in place of the list, for a saved repository that gives no
 * skills. The lookup worked, and only the value needs a change, so the
 * notice is neutral. `rulesFile` marks a saved path of a rules file, which
 * a private repository does not give either.
 */
function NoSkillsNotice(props: {
  cause: NoSkillsCause
  repository: string
  viewer: SkillsViewer
  rulesFile: boolean
}) {
  const text = skillsNoticeText(props)
  return (
    <notice.Component
      body={
        <inlineText.Component moklyInstance="no-skills-text" text={text.body} />
      }
      icon={noSkillsIcons[props.cause]}
      moklyInstance="no-skills"
      title={text.title}
    />
  )
}

/**
 * What the lookup of the saved repository found: the list of its skills,
 * or a notice in place of the list. A lookup that did not end gives the
 * notice of data that did not load, with Try again. The list and the
 * notices belong to the saved repository, so unsaved text in the field
 * changes neither of them. `rulesFile` marks a saved path of a rules file.
 */
export function LookupResult(props: {
  lookup?: SkillsLookup
  repository: string
  viewer: SkillsViewer
  rulesFile: boolean
}) {
  const { lookup, repository, viewer, rulesFile } = props
  if (lookup === undefined || repository === '') return null
  switch (lookup.result) {
    case 'failed':
      return (
        <loadFailure.Component
          body={copy.failed.body}
          moklyInstance="skills-failed"
          title={copy.failed.title}
        />
      )
    case 'private':
    case 'not-found':
      return (
        <NoSkillsNotice
          cause={lookup.result}
          repository={repository}
          rulesFile={rulesFile}
          viewer={viewer}
        />
      )
    case 'found':
      if (lookup.skills.length === 0 && !lookup.incomplete) {
        return (
          <NoSkillsNotice
            cause="without-skills"
            repository={repository}
            rulesFile={rulesFile}
            viewer={viewer}
          />
        )
      }
      return (
        <skillList.Component
          moklyInstance="skill-list"
          skills={lookup.skills}
          {...defined({ incomplete: lookup.incomplete })}
        />
      )
  }
}

/**
 * The notice of the saved rules file, when the lookup gives one: a path
 * that the tree does not hold, or a file over 32 KB. It comes first among
 * the results of the lookup, before the list of skills. It belongs to the
 * saved path, as the list belongs to the saved repository.
 */
export function RulesFileResult(props: {
  rules?: SkillsRules
  viewer: SkillsViewer
}) {
  const { rules } = props
  if (rules === undefined) return null
  const cause = rulesFileCause(rules.saved, rules.lookup)
  if (cause === undefined) return null
  return (
    <rulesFileNotice.Component
      cause={cause}
      moklyInstance="rules-file-notice"
      path={rules.saved}
      viewer={props.viewer}
    />
  )
}
