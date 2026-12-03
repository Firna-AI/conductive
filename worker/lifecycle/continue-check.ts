import { requireGitBranchName } from '../github/branch-name'
import { BASE_CHANGE_GIT } from './base-change-commands'
import { shellQuote } from './commands'
import { readLocalFetchCommits } from './continue-types'
import { isolatedSourceCommand } from './image-sources/native-command'
import { localWorkCommand, localWorkResult } from './local-work'

export function continueCheckCommand(directory: string, baseBranch: string) {
  requireGitBranchName(baseBranch)
  const base = shellQuote(`refs/remotes/origin/${baseBranch}^{commit}`)
  const commits = isolatedSourceCommand(
    [
      `cd ${shellQuote(directory)}`,
      'test -d .git && test ! -L .git && test -d .git/objects && test ! -L .git/objects || exit 0',
      'test ! -e .git/shallow && test ! -L .git/shallow || exit 0',
      'test ! -e .git/objects/info/alternates && test ! -L .git/objects/info/alternates || exit 0',
      `head=$(${BASE_CHANGE_GIT} rev-parse --verify --quiet 'HEAD^{commit}') || exit 0`,
      `base=$(${BASE_CHANGE_GIT} rev-parse --verify --quiet ${base}) || exit 0`,
      'printf \'%s\\n\' "$head" "$base"',
    ].join('\n'),
    true,
  )
  return `${localWorkCommand(directory)}\n${commits} || true`
}

/** The commit lines follow the existing NUL-delimited local-work reply. */
export function continueCheckResult(output: string) {
  const newline = output.indexOf('\n', output.lastIndexOf('\0') + 1)
  const end = newline < 0 ? output.length : newline + 1
  return {
    localWork: localWorkResult(output.slice(0, end)),
    localCommits: readLocalFetchCommits(
      output.slice(end).trimEnd().split('\n'),
    ),
  }
}
