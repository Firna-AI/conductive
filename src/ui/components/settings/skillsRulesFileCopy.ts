import {
  skillsCopy,
  type SkillsNoticeText,
  type SkillsViewer,
} from './skillsCopy'

/** A saved path that gives a notice: no file of the tree, or a file over 32 KB. */
export type RulesFileCause = 'missing' | 'large'

/**
 * The words of the Rules file field of the Skills section. The field takes
 * a path in the skills repository, and the agents of every workspace of
 * the org follow that file in each session. Nothing loads until an admin
 * saves a path. A changed path applies at the next start or resume of each
 * cloud computer, as a changed repository does, so the hint ends with the
 * timing words of the Repository field. The words live here so that the
 * app shell and the members UI can share them with the mockups.
 */
export const skillsRulesFileCopy = {
  /** The label of the field, and the term of the read-only value. */
  label: 'Rules file',
  /** A path in the repository, as the placeholder of Repository is a name. */
  placeholder: 'path/to/AGENTS.md',
  /** Under the field: what the file does, and when a change applies. */
  hint: `Agents in every workspace follow this file. ${skillsCopy.hint}`,
  /**
   * Before the hint, while the Repository field names another repository
   * than the saved one, and its change cleared the saved path.
   */
  cleared: 'A new repository starts without a rules file.',
  /** The suggestion of an empty field: a file that the lookup found. */
  suggestion: (path: string): string => `The repository has \`${path}\`.`,
  /** The one action of the suggestion, which fills the field. */
  use: {
    label: 'Use this file',
    spoken: (path: string): string => `Use ${path} as the rules file`,
  },
} as const

/**
 * What each viewer can do about a saved path that the tree does not hold.
 * An admin changes the field. A member reads who can act. In a suspended
 * org nobody can, and the notice of the org says why.
 */
const recovery: Readonly<Record<SkillsViewer, string>> = {
  admin: 'Check the path, then save.',
  member: 'An admin can check the path.',
  suspended: '',
}

/**
 * The notice of a saved path, among the results of the lookup. A path that
 * the tree does not hold gives no rules, because the runner loads only a
 * file of the copy. A file over 32 KB still loads, and its notice reads the
 * same for each viewer, because it names no action of an admin.
 */
export function rulesFileNoticeText(props: {
  cause: RulesFileCause
  path: string
  viewer: SkillsViewer
}): SkillsNoticeText {
  const { path } = props
  switch (props.cause) {
    case 'missing':
      return {
        title: `${path} was not found`,
        body: [
          'The repository has no file at this path, so agents get no rules from it.',
          recovery[props.viewer],
        ]
          .filter((part) => part !== '')
          .join(' '),
      }
    case 'large':
      return {
        title: `${path} is over 32 KB`,
        body: 'Agents still follow all of it, but it takes up context in every session.',
      }
  }
}
