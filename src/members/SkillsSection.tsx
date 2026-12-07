import {
  FileWarning,
  FileX,
  FolderSearch,
  Lock,
  SearchX,
  type LucideIcon,
} from 'lucide-react'
import {
  skillCount,
  skillsCopy,
  skillsNoticeText,
  type NoSkillsCause,
  type SkillsViewer,
} from '../ui/components/settings/skillsCopy'
import {
  rulesFileNoticeText,
  skillsRulesFileCopy,
  type RulesFileCause,
} from '../ui/components/settings/skillsRulesFileCopy'
import {
  skillsTrustCopy,
  trustHint,
} from '../ui/components/settings/skillsTrustCopy'
import { rulesFileNotice, shownSkills } from '../app/skills-lookup'
import type { SkillsRepositoryLookupResponse } from '../shared/org-settings'
import { ExternalLink } from '../shell/ui/links'
import type { Resource } from './useResource'
import { InlineText } from './ui/InlineText'
import { Loading, LoadFailure } from './ui/Loading'
import { Notice } from './ui/Notice'
import { Section, SectionText } from './ui/Section'
import styles from './SkillsSection.module.css'

/** The icon of each notice of a saved repository that gives no skills. */
const noSkillsIcons: Readonly<Record<NoSkillsCause, LucideIcon>> = {
  private: Lock,
  'not-found': SearchX,
  'without-skills': FolderSearch,
}

/**
 * The skills that the lookup found: their number, then the name of each
 * skill folder, in the order of the lookup. `incomplete` adds the note of
 * a file tree that GitHub cut short, which shows alone when the cut tree
 * holds no skill.
 */
function SkillList(props: { skills: readonly string[]; incomplete: boolean }) {
  const { skills } = props
  return (
    <div className={styles.skills}>
      {skills.length > 0 ? (
        <>
          <p className={styles.skillCount}>{skillCount(skills.length)}</p>
          <ul aria-label={skillsCopy.list} className={styles.skillList}>
            {skills.map((name) => (
              <li className={styles.skill} key={name}>
                {name}
              </li>
            ))}
          </ul>
        </>
      ) : null}
      {props.incomplete ? (
        <SectionText muted>{skillsCopy.incomplete}</SectionText>
      ) : null}
    </div>
  )
}

/** The icon of each notice of a saved rules file. */
const rulesFileIcons: Readonly<Record<RulesFileCause, LucideIcon>> = {
  missing: FileX,
  large: FileWarning,
}

/**
 * The notice of the saved rules file, with the words of the tab of an
 * admin: a path that the tree does not hold, or a file over 32 KB.
 */
function RulesFileNotice(props: {
  cause: RulesFileCause
  path: string
  viewer: SkillsViewer
}) {
  const text = rulesFileNoticeText(props)
  return (
    <Notice
      body={text.body}
      icon={rulesFileIcons[props.cause]}
      title={text.title}
    />
  )
}

/**
 * What the lookup of the saved repository gives: a quiet line while it
 * runs, the list of skills, a notice in place of the list, or the notice
 * of data that did not load, with Try again. A failed request shows the
 * message of the API, such as an expired GitHub sign-in. The notice of the
 * saved rules file `rulesFile` comes first, when the lookup gives one. A
 * member reads that an admin can act, and in a suspended org the notices
 * name nobody.
 */
function LookupResult(props: {
  lookup: Resource<SkillsRepositoryLookupResponse>
  rulesFile: string
  onRetry: () => void
  viewer: SkillsViewer
}) {
  const { lookup, onRetry, rulesFile, viewer } = props
  const title = skillsCopy.failed.title
  if (lookup.status === 'loading') return <Loading label="Loading the skills" />
  if (lookup.status === 'failed') {
    return (
      <LoadFailure message={lookup.message} onRetry={onRetry} title={title} />
    )
  }
  const cause = rulesFileNotice(lookup.value, rulesFile)
  const rules =
    cause === undefined ? null : (
      <RulesFileNotice cause={cause} path={rulesFile} viewer={viewer} />
    )
  const shown = shownSkills(lookup.value)
  switch (shown.kind) {
    case 'list':
      return (
        <>
          {rules}
          <SkillList incomplete={shown.incomplete} skills={shown.skills} />
        </>
      )
    case 'failed':
      return (
        <LoadFailure
          message={skillsCopy.failed.body}
          onRetry={onRetry}
          title={title}
        />
      )
    case 'notice': {
      const text = skillsNoticeText({
        cause: shown.cause,
        repository: lookup.value.repository,
        viewer,
        rulesFile: rulesFile !== '',
      })
      return (
        <>
          {rules}
          <Notice
            body={<InlineText text={text.body} />}
            icon={noSkillsIcons[shown.cause]}
            title={text.title}
          />
        </>
      )
    }
  }
}

/** A row of the saved values: its term and its value, as code with `mono`. */
function Detail(props: { term: string; value: string; mono?: boolean }) {
  return (
    <div className={styles.detail}>
      <dt className={styles.term}>{props.term}</dt>
      <dd className={props.mono ? styles.detailMono : styles.detailValue}>
        {props.value}
      </dd>
    </div>
  )
}

/**
 * What the saved trust choice does, then how long a running cloud computer
 * keeps the choice that it started with, then the link to the guide, which
 * opens in a new tab.
 */
function SavedTrustHint(props: { trusted: boolean }) {
  const hint = trustHint({ trusted: props.trusted, replaced: false })
  return (
    <p className={styles.trustHint}>
      {hint} {skillsTrustCopy.note}{' '}
      <ExternalLink href={skillsTrustCopy.guide.href}>
        {skillsTrustCopy.guide.label}
      </ExternalLink>
    </p>
  )
}

/**
 * The skills repository of the org as text, without a field or Save, for a
 * member who is not an admin (skills decision 2 A), and for everyone in a
 * suspended org. A saved rules file shows as the Rules file row, with its
 * path as code. A repository named as owner/name has a trust choice, which
 * shows as the Trust row with its hint, without a switch. Under them, the
 * notice of the rules file, then the skills that the lookup found, or a
 * notice in place of them. Without a saved repository, a member reads that
 * an admin can choose one, and a suspended org says only that none is
 * chosen.
 */
export function SkillsSection(props: {
  /** The saved owner/name, or empty text when the org has none. */
  repository: string
  /**
   * The saved path of the rules file, or empty text when the org has none,
   * also when the saved text names no repository.
   */
  rulesFile: string
  /**
   * The saved trust choice, or `undefined` when the saved text names no
   * repository, which has no choice.
   */
  trusted?: boolean
  lookup: Resource<SkillsRepositoryLookupResponse>
  onRetry: () => void
  suspended: boolean
}) {
  const { rulesFile, trusted } = props
  const viewer = props.suspended ? 'suspended' : 'member'
  return (
    <Section description={skillsCopy.description} title={skillsCopy.title}>
      {props.repository === '' ? (
        <SectionText muted>{skillsCopy.empty[viewer]}</SectionText>
      ) : (
        <>
          <dl className={styles.details}>
            <Detail term={skillsCopy.label} value={props.repository} />
            {rulesFile === '' ? null : (
              <Detail mono term={skillsRulesFileCopy.label} value={rulesFile} />
            )}
            {trusted === undefined ? null : (
              <Detail
                term={skillsTrustCopy.term}
                value={
                  trusted ? skillsTrustCopy.trusted : skillsTrustCopy.untrusted
                }
              />
            )}
          </dl>
          {trusted === undefined ? null : <SavedTrustHint trusted={trusted} />}
          <LookupResult
            lookup={props.lookup}
            onRetry={props.onRetry}
            rulesFile={rulesFile}
            viewer={viewer}
          />
        </>
      )}
    </Section>
  )
}
