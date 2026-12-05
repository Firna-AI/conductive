import type { HttpFetch } from '../env'
import { HttpError } from '../http'
import type { BranchRepository } from './branch-data'
import { requireGitBranchName } from './branch-name'
import { branchQuery } from './branch-query'
import type { GitHubSnapshot } from './contracts'
import { githubFailure, object, text } from './parsers'

const BRANCH = `query RepositoryBranch($owner: String!, $name: String!, $ref: String!) {
  repository(owner: $owner, name: $name) { databaseId ref(qualifiedName: $ref) { name } }
}`

export async function checkRepositoryBranch(
  fetch: HttpFetch,
  token: string,
  repository: BranchRepository,
  branch: string,
): Promise<void> {
  const result = await branchQuery(fetch, token, repository, BRANCH, {
    ref: `refs/heads/${branch}`,
  })
  if (result.ref === null)
    throw new HttpError(
      404,
      'branch_not_found',
      `The branch \`${branch}\` is no longer on GitHub.`,
    )
  if (text(object(result.ref).name) !== branch)
    throw new Error('Unexpected GitHub branch')
}

export async function deletedBaseChange(
  fetch: HttpFetch,
  token: string,
  repository: BranchRepository,
  from: string | null,
): Promise<GitHubSnapshot['baseChange']> {
  if (from === null) return undefined
  requireGitBranchName(from)
  try {
    await checkRepositoryBranch(fetch, token, repository, from)
    return undefined
  } catch (error) {
    if (!(error instanceof HttpError) || error.code !== 'branch_not_found')
      throw error
    const to = repository.defaultBranch
    requireGitBranchName(to)
    if (from === to) throw githubFailure()
    return { from, to }
  }
}
