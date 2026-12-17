import { Input } from '@firna/ui/input'
import { FolderSearch, Lock, SearchX, type LucideIcon } from 'lucide-react'
import { InlineText } from '../../ui/components/common/InlineText'
import { Notice } from '../../ui/components/common/Notice'
import { useControlSizes } from '../../ui/components/common/touch'
import { Section } from '../../ui/components/settings/Section'
import { SkillList } from '../../ui/components/settings/SkillList'
import {
  skillsCopy as copy,
  skillsNoticeText,
  type NoSkillsCause,
} from '../../ui/components/settings/skillsCopy'
import { RulesFileNotice } from '../../ui/components/settings/SkillsRulesFile'
import { rulesFileNotice, shownSkills } from '../../app/skills-lookup'
import type { SkillsModel } from '../../app/skills-model'
import {
  followSkillsDraft,
  namesSkillsRepository,
  replacesSkillsRepository,
  sameSkillsChoice,
  settleSkillsDraft,
  skillsDraft,
  withSkillsRepository,
  type SkillsChoice,
  type SkillsDraft,
} from '../../app/skills-trust'
import { useStore, valueOf } from '../../app/store'
import type { SkillsRepositoryLookupResponse } from '../../shared/org-settings'
import { DEFAULT_SKILLS_RULES_FILE } from '../../shared/skills-repository-settings'
import { ActionButton } from '../ui/actions'
import { LoadFailure } from '../ui/LoadFailure'
import { useAction } from '../ui/useAction'
import { useSavedDraft, type DraftMode } from '../ui/useSavedDraft'
import { Loaded } from './LoadState'
import { RulesFile } from './SkillsRulesFile'
import { TrustSwitch } from './SkillsTrust'

/** The icon of each notice of a saved repository that gives no skills. */
const noSkillsIcons: Readonly<Record<NoSkillsCause, LucideIcon>> = {
  private: Lock,
  'not-found': SearchX,
  'without-skills': FolderSearch,
}

/**
 * How the draft of the section follows the saved choice, as
 * `followSkillsDraft` and `settleSkillsDraft` say. No newer saved choice
 * counts as the answer of a save, so a changed value keeps what went out
 * while its save waits, and the success of the save settles it.
 */
const skillsDraftMode: DraftMode<SkillsDraft> = {
  same: sameSkillsChoice,
  follow: (state, saved) => ({
    ...state,
    saved,
    draft: followSkillsDraft(state.draft, state.saved, saved),
  }),
  settle: ({ draft, saved, sent }) => ({
    saved,
    draft: sent ? settleSkillsDraft(draft, saved, sent.value) : draft,
    sent: null,
  }),
}

/**
 * What the lookup found in the saved repository: the list of its skills,
 * or a notice in place of the list. The notice of a repository that gives
 * no skills is neutral, because only the value needs a change. A lookup
 * that GitHub did not answer gives the notice of data that did not load,
 * with Try again. `rulesFile` is the saved path, which a private
 * repository does not give either.
 */
function FoundSkills(props: {
  found: SkillsRepositoryLookupResponse
  rulesFile: string
  retry: () => Promise<void>
}) {
  const shown = shownSkills(props.found)
  switch (shown.kind) {
    case 'list':
      return <SkillList incomplete={shown.incomplete} skills={shown.skills} />
    case 'failed':
      return (
        <LoadFailure
          body={copy.failed.body}
          retry={props.retry}
          title={copy.failed.title}
        />
      )
    case 'notice': {
      const text = skillsNoticeText({
        cause: shown.cause,
        repository: props.found.repository,
        viewer: 'admin',
        rulesFile: props.rulesFile !== '',
      })
      return (
        <Notice
          body={<InlineText text={text.body} />}
          icon={noSkillsIcons[shown.cause]}
          title={text.title}
        />
      )
    }
  }
}

/**
 * The results of the lookup: first the notice of the saved rules file,
 * when the lookup gives one, then the skills or the notice in their place.
 */
function LookupResults(props: {
  found: SkillsRepositoryLookupResponse
  rulesFile: string
  retry: () => Promise<void>
}) {
  const { found, rulesFile } = props
  const cause = rulesFileNotice(found, rulesFile)
  return (
    <>
      {cause === undefined ? null : (
        <RulesFileNotice cause={cause} path={rulesFile} viewer="admin" />
      )}
      <FoundSkills found={found} retry={props.retry} rulesFile={rulesFile} />
    </>
  )
}

/**
 * The public GitHub repository whose skills the agents of every workspace
 * of the org use. Only an admin changes it, because it changes the work
 * of every agent of the org. The admin changes it in a
 * field that takes owner/name or a link from GitHub, which the Worker
 * saves as owner/name. An empty Save removes the repository. The field
 * stays mounted through its saves, so it keeps the text typed while a save
 * runs. Under the fields, the section shows the notice of the saved rules
 * file, then lists the skills that the lookup found in the saved
 * repository, or a notice in place of the list. Unsaved text changes none
 * of them. A failed lookup shows its notice with Try again, and an expired
 * GitHub sign-in shows the message of the API, as other GitHub reads do.
 *
 * While the field names a repository, the Rules file field and then the
 * trust switch show under it. The field, the rules file, and the switch
 * form one draft: each edit of the repository turns the switch off, so
 * trust never passes to another repository, and another repository starts
 * with an empty Rules file field. While that field is empty, it suggests
 * the `global/AGENTS.md` that the lookup found in the saved repository.
 * Save repository waits for a change of any of them, and saves them in
 * one write. The write sends the path and the trust choice only when the
 * admin changed them, so a save never brings back or clears a value that
 * another admin saved. While the field names the saved repository, also
 * after another admin saved the one that the admin typed, each value that
 * the admin did not change shows the newest saved value. A failed save
 * keeps the draft. The draft settles to the choice that the answer saved,
 * such as an untrusted repository when the Worker saved no grant.
 */
export function SkillsSection(props: {
  model: SkillsModel
  /** The saved owner/name, or empty text, its rules file, and its trust. */
  saved: SkillsChoice
}) {
  const { model, saved } = props
  const { field } = useControlSizes()
  const draft = useSavedDraft(skillsDraft(saved, saved), skillsDraftMode)
  const lookup = useStore(model.skills)
  const save = useAction(
    () => draft.save((sent) => model.saveSkillsRepository(sent)),
    'The skills repository was not saved',
  )
  const choice = draft.draft
  const edit = (next: SkillsChoice) => draft.change(skillsDraft(next, saved))
  const changed = !sameSkillsChoice(choice, saved)
  const replaced = replacesSkillsRepository(choice.repository, saved.repository)
  const suggests = !replaced && valueOf(lookup)?.hasDefaultRulesFile === true
  const submit = () => {
    if (changed) save.run()
  }
  const retry = () => model.loadSkills()
  return (
    <Section
      actions={
        <ActionButton
          busy={save.pending}
          disabled={!changed}
          keepFocus
          onPress={submit}
        >
          {copy.save}
        </ActionButton>
      }
      description={copy.description}
      title={copy.title}
    >
      <Input
        autoCapitalize="none"
        autoComplete="off"
        autoCorrect={false}
        hint={copy.hint}
        label={copy.label}
        onChangeText={(text) => edit(withSkillsRepository(choice, text, saved))}
        onSubmitEditing={submit}
        placeholder={copy.placeholder}
        size={field}
        spellCheck={false}
        value={choice.repository}
      />
      {namesSkillsRepository(choice.repository) ? (
        <>
          <RulesFile
            cleared={replaced && saved.rulesFile !== ''}
            onChange={(rulesFile) => edit({ ...choice, rulesFile })}
            onSubmit={submit}
            suggestion={suggests ? DEFAULT_SKILLS_RULES_FILE : undefined}
            value={choice.rulesFile}
          />
          <TrustSwitch
            onChange={(trusted) => edit({ ...choice, trusted })}
            replaced={replaced}
            trusted={choice.trusted}
          />
        </>
      ) : null}
      {saved.repository === '' ? null : (
        <Loaded failure={copy.failed.title} retry={retry} value={lookup}>
          {(found) => (
            <LookupResults
              found={found}
              retry={retry}
              rulesFile={saved.rulesFile}
            />
          )}
        </Loaded>
      )}
    </Section>
  )
}
