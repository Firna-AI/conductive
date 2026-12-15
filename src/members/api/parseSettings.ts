import type {
  BuildLogEvent,
  BuildResponse,
  BuildsResponse,
  ImageBuild,
  OrgSettings,
  RepositoriesResponse,
  Repository,
  SkillsRepositoryLookupResponse,
  SkillsRulesFileLookup,
} from '../../shared/org-settings'
import type { SkillFolderClash } from '../../shared/skill-folders'
import {
  count,
  countOrNull,
  optionalCount,
  flag,
  list,
  nested,
  object,
  oneOf,
  ResponseShapeError,
  text,
  textOrNull,
} from './json'

type BuildKind = ImageBuild['kind']
type BuildState = ImageBuild['state']

const buildKinds: Readonly<Record<BuildKind, BuildKind>> = {
  build: 'build',
  refresh: 'refresh',
}
const buildStates: Readonly<Record<BuildState, BuildState>> = {
  running: 'running',
  succeeded: 'succeeded',
  failed: 'failed',
}

function repository(value: unknown): Repository {
  const source = object(value, 'repository')
  return {
    id: text(source, 'id'),
    orgId: text(source, 'orgId'),
    githubId: count(source, 'githubId'),
    fullName: text(source, 'fullName'),
    description: text(source, 'description'),
    defaultBranch: text(source, 'defaultBranch'),
    installationId: count(source, 'installationId'),
    selected: flag(source, 'selected'),
  }
}

export function parseRepositories(value: unknown): RepositoriesResponse {
  const source = object(value, 'repositories response')
  return { repositories: list(source, 'repositories', repository) }
}

/**
 * Keeps only the name and the Secret mark of each env var. A value never
 * reaches the screen. A reply without a mark counts as secret, the safe
 * side, as the Worker reads an old variable.
 */
function envVar(value: unknown): OrgSettings['envVars'][number] {
  const source = object(value, 'env var')
  return {
    name: text(source, 'name'),
    secret: source.secret === undefined ? true : flag(source, 'secret'),
  }
}

/** A missing trusted repository in an older reply means untrusted. */
export function parseSettings(value: unknown): OrgSettings {
  const source = nested(object(value, 'settings response'), 'settings')
  return {
    installScript: text(source, 'installScript'),
    startupScript: text(source, 'startupScript'),
    ...(source.skillsRepository === undefined
      ? {}
      : { skillsRepository: text(source, 'skillsRepository') }),
    ...(source.skillsRulesFile === undefined
      ? {}
      : { skillsRulesFile: text(source, 'skillsRulesFile') }),
    trustedSkillsRepository:
      source.trustedSkillsRepository === undefined
        ? ''
        : text(source, 'trustedSkillsRepository'),
    envVars: list(source, 'envVars', envVar),
    updatedAt: count(source, 'updatedAt'),
  }
}

type SkillsNotice = NonNullable<SkillsRepositoryLookupResponse['notice']>

const skillsNotices: Readonly<Record<SkillsNotice, SkillsNotice>> = {
  private: 'private',
  'not-found': 'not-found',
  'no-skills': 'no-skills',
  incomplete: 'incomplete',
  failed: 'failed',
}

function skillClash(value: unknown): SkillFolderClash {
  const source = object(value, 'skill clash')
  return {
    name: text(source, 'name'),
    keptPath: text(source, 'keptPath'),
    skippedPath: text(source, 'skippedPath'),
  }
}

type RulesFileKind = SkillsRulesFileLookup['kind']
const rulesFileKinds: Readonly<Record<RulesFileKind, RulesFileKind>> = {
  file: 'file',
  link: 'link',
  missing: 'missing',
}

function rulesFile(value: unknown): SkillsRulesFileLookup {
  const source = object(value, 'skills rules file')
  const path = text(source, 'path')
  const kind = oneOf(source, 'kind', rulesFileKinds)
  return kind === 'file'
    ? { path, kind, sizeBytes: countOrNull(source, 'sizeBytes') }
    : { path, kind }
}

/** What the lookup of the saved skills repository found on GitHub. */
export function parseSkillsLookup(
  value: unknown,
): SkillsRepositoryLookupResponse {
  const source = object(value, 'skills lookup')
  return {
    repository: text(source, 'repository'),
    skills: list(source, 'skills', (item) => {
      if (typeof item !== 'string')
        throw new ResponseShapeError('skills is not a list of text')
      return item
    }),
    notice:
      source.notice === null ? null : oneOf(source, 'notice', skillsNotices),
    clashes: list(source, 'clashes', skillClash),
    ...(source.hasDefaultRulesFile === undefined
      ? {}
      : { hasDefaultRulesFile: flag(source, 'hasDefaultRulesFile') }),
    ...(source.rulesFile === undefined
      ? {}
      : { rulesFile: rulesFile(source.rulesFile) }),
  }
}

function imageBuild(value: unknown): ImageBuild {
  const source = object(value, 'build')
  return {
    id: text(source, 'id'),
    orgId: text(source, 'orgId'),
    kind: oneOf(source, 'kind', buildKinds),
    state: oneOf(source, 'state', buildStates),
    startedAt: count(source, 'startedAt'),
    completedAt: countOrNull(source, 'completedAt'),
    durationMs: countOrNull(source, 'durationMs'),
    error: textOrNull(source, 'error'),
    storageTotalBytes: optionalCount(source, 'storageTotalBytes'),
    storageFreeBytes: optionalCount(source, 'storageFreeBytes'),
  }
}

export function parseBuilds(value: unknown): BuildsResponse {
  const source = object(value, 'builds response')
  const changes = nested(source, 'changes')
  return {
    builds: list(source, 'builds', imageBuild),
    currentImageBuildId: textOrNull(source, 'currentImageBuildId'),
    changes: {
      installScript: flag(changes, 'installScript'),
      addedRepositories: list(changes, 'addedRepositories', changedRepository),
      removedRepositories: list(
        changes,
        'removedRepositories',
        changedRepository,
      ),
    },
  }
}

function changedRepository(value: unknown) {
  const source = object(value, 'changed repository')
  return { id: text(source, 'id'), fullName: text(source, 'fullName') }
}

function logEvent(value: unknown): BuildLogEvent {
  const source = object(value, 'log event')
  return {
    eventNumber: count(source, 'eventNumber'),
    occurredAt: count(source, 'occurredAt'),
    text: text(source, 'text'),
  }
}

export function parseBuild(value: unknown): BuildResponse {
  const source = object(value, 'build response')
  return {
    build: imageBuild(source.build),
    log: list(source, 'log', logEvent),
  }
}
