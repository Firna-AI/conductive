import { Input } from '@firna/ui/input'
import { noop } from '../../../../../src/ui/noop'
import { actionButton } from '../../entries/components/common/actions.mockup'
import { useControlSizes } from '../../../../../src/ui/components/common/touch'
import { detailList } from '../../entries/components/settings/DetailList.mockup'
import type { ReadOnlyCause } from '../../../../../src/ui/components/settings/readOnlyCause'
import {
  section,
  sectionText,
} from '../../entries/components/settings/Section.mockup'
import {
  type SkillsLookup,
  skillsCopy as copy,
} from '../../../../../src/ui/components/settings/skillsCopy'
import { skillsRulesFileCopy as rulesCopy } from '../../../../../src/ui/components/settings/skillsRulesFileCopy'
import { rulesFileField } from '../../entries/components/settings/SkillsRulesFile.mockup'
import {
  savedTrustHint,
  trustSwitch,
} from '../../entries/components/settings/SkillsTrust.mockup'
import { LookupResult, RulesFileResult } from './SkillsLookupResult'
import { rulesFileDetail, type SkillsRules } from './skillsRules'
import { type SkillsTrust, trustDetail } from './SkillsTrust'
import { defined } from '../../defined'

/**
 * The field of an admin. It takes owner/name or a link from GitHub, and
 * Save stores owner/name.
 */
function RepositoryField(props: { value: string }) {
  const { field } = useControlSizes()
  return (
    <Input
      autoCapitalize="none"
      autoComplete="off"
      autoCorrect={false}
      hint={copy.hint}
      label={copy.label}
      onChangeText={noop}
      placeholder={copy.placeholder}
      size={field}
      spellCheck={false}
      value={props.value}
    />
  )
}

/**
 * The Rules file field of an admin. While it is empty, it suggests the
 * file that the lookup of the saved repository found, with Use this file,
 * which only fills the field.
 */
function RulesFile(props: {
  path: string
  cleared: boolean
  suggestion?: string
}) {
  const { suggestion } = props
  return (
    <rulesFileField.Component
      cleared={props.cleared}
      moklyInstance="rules-file"
      value={props.path}
      {...defined({
        suggestion,
        use:
          suggestion === undefined ? undefined : (
            <actionButton.Component
              accessibilityLabel={rulesCopy.use.spoken(suggestion)}
              moklyInstance="use-rules-file"
            >
              {rulesCopy.use.label}
            </actionButton.Component>
          ),
      })}
    />
  )
}

/**
 * The saved repository, its rules file, and its trust choice as read-only
 * rows, then what the choice does. Text that names no repository has
 * neither a rules file nor a choice. A repository without a saved path has
 * no row of the rules file.
 */
function SavedSkills(props: {
  repository: string
  rules?: SkillsRules
  trust?: SkillsTrust
}) {
  const { rules, trust } = props
  const path = rules?.saved ?? ''
  return (
    <>
      <detailList.Component
        moklyInstance="saved-repository"
        rows={[
          { term: copy.label, value: props.repository },
          ...(path === '' ? [] : [rulesFileDetail(path)]),
          ...(trust ? [trustDetail(trust.saved)] : []),
        ]}
      />
      {trust ? (
        <savedTrustHint.Component
          moklyInstance="saved-trust"
          trusted={trust.saved}
        />
      ) : null}
    </>
  )
}

/**
 * The public GitHub repository whose skills the agents of every workspace
 * of the org use. Only an admin changes it, because it changes the work of
 * every agent of the org. `repository` is the
 * saved owner/name, or none for an org without one, such as a new org.
 * `lookup` is what the lookup of the saved repository found on GitHub, and
 * the section lists those skills under the repository. `draft` is the
 * text of the field when an admin changed it and has not saved, such as a
 * pasted link.
 *
 * `rules` is the rules file of the repository, while the field names one:
 * a path under the Repository field, which the agents of every workspace
 * follow. A change of the repository clears the path of the draft, and the
 * suggestion of the lookup then waits for the next Save. `trust` is the
 * trust choice of the repository: a switch under the rules file, off for
 * each new repository. The field, the rules file, and the switch form one
 * draft, and Save repository waits for a change of any of them. `readOnly`
 * shows the saved values as text, without the fields, the switch, and
 * Save, for a member who is not an admin and in a suspended org.
 */
export function SkillsSection(props: {
  repository?: string
  lookup?: SkillsLookup
  draft?: string
  rules?: SkillsRules
  trust?: SkillsTrust
  readOnly?: ReadOnlyCause
}) {
  const saved = props.repository ?? ''
  const { rules, trust } = props
  const savesRulesFile = (rules?.saved ?? '') !== ''
  if (props.readOnly) {
    return (
      <section.Component
        description={copy.description}
        moklyInstance="skills"
        title={copy.title}
      >
        {saved ? (
          <SavedSkills repository={saved} rules={rules} trust={trust} />
        ) : (
          <sectionText.Component moklyInstance="no-repository" muted>
            {copy.empty[props.readOnly]}
          </sectionText.Component>
        )}
        <RulesFileResult rules={rules} viewer={props.readOnly} />
        <LookupResult
          lookup={props.lookup}
          repository={saved}
          rulesFile={savesRulesFile}
          viewer={props.readOnly}
        />
      </section.Component>
    )
  }
  const value = props.draft ?? saved
  const replaced = value !== saved
  const trusted = trust ? (trust.draft ?? trust.saved) : false
  const path = rules ? (rules.draft ?? rules.saved) : ''
  const changed =
    replaced ||
    (trust ? trusted !== trust.saved : false) ||
    (rules ? path !== rules.saved : false)
  return (
    <section.Component
      actions={
        <actionButton.Component
          disabled={!changed}
          moklyInstance="save-repository"
        >
          {copy.save}
        </actionButton.Component>
      }
      description={copy.description}
      moklyInstance="skills"
      title={copy.title}
    >
      <RepositoryField value={value} />
      {rules ? (
        <RulesFile
          cleared={replaced && rules.saved !== ''}
          path={path}
          suggestion={replaced ? undefined : rules.lookup?.suggestion}
        />
      ) : null}
      {trust ? (
        <trustSwitch.Component
          moklyInstance="trust"
          replaced={replaced}
          trusted={trusted}
        />
      ) : null}
      <RulesFileResult rules={rules} viewer="admin" />
      <LookupResult
        lookup={props.lookup}
        repository={saved}
        rulesFile={savesRulesFile}
        viewer="admin"
      />
    </section.Component>
  )
}
