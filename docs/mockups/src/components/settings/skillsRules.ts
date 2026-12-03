import {
  type RulesFileCause,
  skillsRulesFileCopy as copy,
} from '../../../../../src/ui/components/settings/skillsRulesFileCopy'

/**
 * What the lookup of the saved repository found for the rules file. `path`
 * is what the file tree of the default branch holds at the saved path: a
 * file, a file over 32 KB, or no file. It is absent while no path is
 * saved, and when the lookup did not read the tree. `suggestion` is a
 * `global/AGENTS.md` of the tree, which an empty field suggests. The
 * lookup never suggests a root `AGENTS.md` or `CLAUDE.md`, because a root
 * file of a skills repository usually holds the rules for work on that
 * repository.
 */
export type RulesFileLookup = {
  path?: 'found' | RulesFileCause
  suggestion?: string
}

/**
 * The rules file of the repository that the Skills section names: the
 * saved path, or empty text while the org has none, the text of the field
 * while an admin has not saved a change, and what the lookup of the saved
 * repository found. The section has a rules file only while its field, or
 * the saved value of a read-only section, names a repository.
 */
export type SkillsRules = {
  saved: string
  draft?: string
  lookup?: RulesFileLookup
}

/** The cause of the notice of a saved path, when the lookup gives one. */
export function rulesFileCause(
  saved: string,
  lookup: RulesFileLookup | undefined,
): RulesFileCause | undefined {
  if (saved === '' || lookup?.path === undefined) return undefined
  return lookup.path === 'found' ? undefined : lookup.path
}

/**
 * The saved path as a row of the read-only details, under the repository.
 * The path shows as code, and the row is data for the registered list.
 */
export function rulesFileDetail(path: string): {
  term: string
  value: string
  mono: boolean
} {
  return { term: copy.label, value: path, mono: true }
}
