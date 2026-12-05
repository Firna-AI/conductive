import type { GitHubBanner } from '../../src/shared/github'
import { isGitCommitOid } from '../../src/shared/git-commit-oid'
import { parsePull, pullBanner, type GitHubPull } from './banner'
import { readChecks } from './check-rollup'
import type {
  GitHubBranchDependencies,
  GitHubReadDependencies,
  GitHubSnapshot,
  GitHubWorkspace,
} from './contracts'
import {
  githubFailure,
  githubUrl,
  integer,
  nextPage,
  nodes,
  object,
  text,
} from './parsers'
import { CHECKS, COMPARE, LOOKUP, PULL, REVIEWS } from './queries'
import { readChangesRequestedBy } from './reviewers'
import { graphql } from './transport'
import { deletedBaseChange } from './branch-check'
import { HttpError } from '../http'

interface BranchLookup extends GitHubBranchDependencies {
  defaultBranch: string
  openPullRequest: { number: number; url: string } | null
}

export class GitHubReader {
  private readonly dependencies: GitHubReadDependencies
  private readonly workspace: GitHubWorkspace
  private readonly token: string
  private branchPull: {
    dependencies: BranchLookup
    pull: Record<string, unknown>
  } | null = null

  constructor(
    dependencies: GitHubReadDependencies,
    workspace: GitHubWorkspace,
    token: string,
  ) {
    this.dependencies = dependencies
    this.workspace = workspace
    this.token = token
  }

  private async repository(query: string, variables: Record<string, unknown>) {
    const [owner, name] = this.workspace.fullName.split('/')
    const result = await graphql(this.dependencies.fetch, this.token, query, {
      owner,
      name,
      ...variables,
    })
    const repository = object(result.repository)
    if (integer(repository.databaseId) !== this.workspace.repositoryId)
      throw githubFailure()
    return repository
  }

  async defaultBranch(): Promise<string> {
    const repository = await this.repository(LOOKUP, {
      head: this.workspace.branch,
      ref: `refs/heads/${this.workspace.branch}`,
      states: ['OPEN'],
      after: null,
    })
    return this.repositoryDefault(repository)
  }

  private repositoryDefault(repository: Record<string, unknown>): string {
    return repository.defaultBranchRef === null
      ? this.workspace.defaultBranch
      : text(object(repository.defaultBranchRef).name)
  }

  /** The commits of the head that the base branch does not hold. */
  async aheadBy(baseBranch: string, headSha: string): Promise<number> {
    const repository = await this.repository(COMPARE, {
      baseRef: `refs/heads/${baseBranch}`,
      headRef: headSha,
    })
    if (repository.ref === null) return 0
    const comparison = object(repository.ref).compare
    return comparison === null ? 0 : integer(object(comparison).aheadBy)
  }

  async read(
    branches?: BranchLookup,
    { storedBase, queued } = {
      storedBase: this.workspace.baseBranch ?? null,
      queued: false,
    },
  ): Promise<GitHubSnapshot> {
    const lookup = branches ?? (await this.dependenciesForBranch())
    const baseChange =
      queued || lookup.openPullRequest
        ? undefined
        : await deletedBaseChange(
            this.dependencies.fetch,
            this.token,
            {
              githubId: this.workspace.repositoryId,
              fullName: this.workspace.fullName,
              defaultBranch: lookup.defaultBranch,
            },
            storedBase,
          )
    const baseBranch = baseChange?.to ?? storedBase ?? lookup.defaultBranch
    if (lookup.pullNumber === null) {
      const snapshot = await this.withoutPull(lookup.headSha, baseBranch)
      if (baseChange) {
        snapshot.banner.baseMoved = baseChange.from
        snapshot.baseChange = baseChange
      }
      return snapshot
    }
    const firstPage =
      this.branchPull?.dependencies === lookup
        ? this.branchPull.pull
        : await this.pull(lookup.pullNumber)
    this.branchPull = null
    const pull = parsePull(firstPage, this.workspace)
    return this.snapshot(
      firstPage,
      pull,
      pull.state === 'MERGED' || (!queued && pull.state === 'OPEN')
        ? pull.baseBranch
        : baseBranch,
      baseChange,
    )
  }

  async queuedPull(pullNumber: number) {
    const page = await this.pull(pullNumber)
    const pull = parsePull(page, this.workspace)
    const base = this.workspace.baseBranch ?? this.workspace.defaultBranch
    const snapshot = await this.snapshot(page, pull, base).catch(
      (error: unknown) => {
        if (error instanceof HttpError && error.code === 'github_pending')
          return null
        throw error
      },
    )
    return {
      pull,
      snapshot,
      nodeId: text(page.id),
      baseHead: isGitCommitOid(page.baseRefOid) ? page.baseRefOid : undefined,
    }
  }

  async pullDetails(pullNumber: number) {
    return parsePull(await this.pull(pullNumber), this.workspace)
  }

  async openPullBase(pullNumber: number) {
    const pull = await this.pull(pullNumber)
    return pull.state === 'OPEN' &&
      pull.headRepository !== null &&
      integer(object(pull.headRepository).databaseId) ===
        this.workspace.repositoryId
      ? text(pull.baseRefName)
      : null
  }

  private async pull(pullNumber: number) {
    const pull = object(
      (await this.repository(PULL, { number: pullNumber })).pullRequest,
    )
    if (integer(pull.number) !== pullNumber) throw githubFailure()
    return pull
  }

  private async snapshot(
    firstPage: Record<string, unknown>,
    pull: GitHubPull,
    baseBranch: string,
    baseChange?: GitHubSnapshot['baseChange'],
  ): Promise<GitHubSnapshot> {
    const checks = await readChecks(pull, firstPage, (after, mergeAfter) =>
      this.repository(CHECKS, { number: pull.number, after, mergeAfter }),
    )
    const reviewers = await readChangesRequestedBy(
      firstPage.latestOpinionatedReviews,
      async (after) =>
        object(
          (await this.repository(REVIEWS, { number: pull.number, after }))
            .pullRequest,
        ).latestOpinionatedReviews,
    )
    return {
      banner: pullBanner(
        { branch: this.workspace.branch, baseBranch },
        pull,
        checks,
        reviewers,
        this.dependencies.now(),
      ),
      checks: { state: 'available', checks },
      headSha: pull.headSha,
      pullBaseBranch: pull.baseBranch,
      ...(isGitCommitOid(firstPage.baseRefOid) && {
        pullBaseSha: firstPage.baseRefOid,
      }),
      ...(baseChange ? { baseChange } : {}),
    }
  }

  async dependenciesForBranch(): Promise<BranchLookup> {
    this.branchPull = null
    let headSha: string | null = null
    let fullName = this.workspace.fullName
    let defaultBranch = this.workspace.defaultBranch
    for (const states of [['OPEN'], ['MERGED', 'CLOSED']]) {
      let after: string | null = null
      do {
        const repository = await this.repository(LOOKUP, {
          head: this.workspace.branch,
          ref: `refs/heads/${this.workspace.branch}`,
          states,
          after,
        })
        fullName = text(repository.nameWithOwner)
        defaultBranch = this.repositoryDefault(repository)
        headSha =
          repository.ref === null
            ? null
            : text(object(object(repository.ref).target).oid)
        const connection = object(repository.pullRequests)
        for (const item of nodes(connection.nodes)) {
          const pull = object(item)
          if (
            pull.headRepository !== null &&
            integer(object(pull.headRepository).databaseId) ===
              this.workspace.repositoryId &&
            text(pull.headRefName) === this.workspace.branch
          ) {
            const open = pull.state === 'OPEN'
            const url = open ? githubUrl(pull.url) : null
            if (open && url === null) throw githubFailure()
            const number = integer(pull.number)
            const dependencies = {
              pullNumber: number,
              headBranch: this.workspace.branch,
              headSha,
              fullName,
              baseBranch: open
                ? text(pull.baseRefName)
                : (this.workspace.baseBranch ?? defaultBranch),
              defaultBranch,
              openPullRequest: url === null ? null : { number, url },
            }
            this.branchPull = { dependencies, pull }
            return dependencies
          }
        }
        after = nextPage(connection.pageInfo, after)
      } while (after !== null)
    }
    return {
      pullNumber: null,
      headBranch: this.workspace.branch,
      headSha,
      fullName,
      baseBranch: this.workspace.baseBranch ?? defaultBranch,
      defaultBranch,
      openPullRequest: null,
    }
  }

  private async withoutPull(
    headSha: string | null,
    baseBranch: string,
  ): Promise<GitHubSnapshot> {
    let ahead = 0
    if (headSha !== null) {
      const repository = await this.repository(COMPARE, {
        baseRef: `refs/heads/${baseBranch}`,
        headRef: headSha,
      })
      const comparison = object(object(repository.ref).compare)
      ahead = integer(comparison.aheadBy)
    }
    const banner: GitHubBanner = {
      state: ahead > 0 ? 'none' : 'no-commits',
      branch: this.workspace.branch,
      baseBranch,
      updatedAt: this.dependencies.now(),
      pullRequest: null,
    }
    return {
      banner,
      checks: { state: 'waiting-for-pull-request', checks: [] },
      headSha,
    }
  }
}
