import { isRecord } from '../http'
import { warnWorker } from '../warnings'
import { DEFAULT_PROVIDER_ACCOUNT } from './account-identity'
import { validSnapshotId } from './instabox/identity'
import { validDomain } from './machine/identity'

interface ProviderDiskLine {
  readonly bytes: number
}

const BOAT_DISK_LINE: ProviderDiskLine = {
  bytes: 72_000_000_000,
}

export type ProviderDiskLines = ReadonlyMap<string, ProviderDiskLine>

export const DEFAULT_PROVIDER_DISK_LINES: ProviderDiskLines = new Map([
  [DEFAULT_PROVIDER_ACCOUNT, BOAT_DISK_LINE],
])

export type ProviderAccountConfiguration =
  | {
      readonly kind: 'boat'
      readonly apiKey: string
      readonly orgId: string
      readonly diskLine: ProviderDiskLine
    }
  | {
      readonly kind: 'e2b'
      readonly apiKey: string
      readonly domain: string
      readonly templateId: string
      readonly diskLine?: never
    }
  | {
      readonly kind: 'instabox'
      readonly apiKey: string
      readonly baseSnapshotId: string
      readonly diskLine?: never
    }

export type ProviderKind = ProviderAccountConfiguration['kind']

/**
 * Whether a stopped sandbox of this kind needs a restart before its provider
 * removes the disk. Only Boat limits a resume by the age of the disk, as the
 * disk line requirements say. Each kind must answer, so a new kind fails the
 * type check here.
 */
export function requiresDiskRestart(kind: ProviderKind): boolean {
  switch (kind) {
    case 'boat':
      return true
    case 'e2b':
    case 'instabox':
      return false
    default:
      return unknownKind(kind)
  }
}

/**
 * Whether a sandbox of this kind can keep its memory at a stop, so that its
 * programs go on at the resume (instabox decision 3 C). A Boat resume only
 * sometimes gets the same machine back, so each Boat stop is cold. Each kind
 * must answer, so a new kind fails the type check here.
 */
export function keepsMemory(kind: ProviderKind): boolean {
  switch (kind) {
    case 'boat':
      return false
    case 'e2b':
    case 'instabox':
      return true
    default:
      return unknownKind(kind)
  }
}

/**
 * The disk that holds the home folder of a sandbox of this kind, whose free
 * storage a build shows (design call 30). Instabox keeps the home folder on
 * its grown `/data` disk. Boat and E2B keep it on `/`, which a build can
 * measure before Boat's background restore of the home folder ends.
 */
export function homeDiskPath(kind: ProviderKind): '/' | '/data' {
  switch (kind) {
    case 'boat':
    case 'e2b':
      return '/'
    case 'instabox':
      return '/data'
    default:
      return unknownKind(kind)
  }
}

function unknownKind(kind: never): never {
  throw new Error(`Unknown sandbox provider kind: ${String(kind)}`)
}

export type ProviderAccountConfigurations = Readonly<
  Record<string, ProviderAccountConfiguration>
>

export interface ProviderAccountEnvironment {
  BOAT_API_KEY: string
  BOAT_ORG_ID: string
  SANDBOX_PROVIDER_ACCOUNTS?: string
}

export function configuredProviderAccounts(
  env: ProviderAccountEnvironment,
): ProviderAccountConfigurations {
  let supplied: unknown = {}
  let invalid = false
  if (env.SANDBOX_PROVIDER_ACCOUNTS) {
    try {
      supplied = JSON.parse(env.SANDBOX_PROVIDER_ACCOUNTS)
    } catch {
      invalid = true
    }
  }
  const entries: [string, ProviderAccountConfiguration][] = []
  if (!isRecord(supplied)) invalid = true
  else
    for (const [id, value] of Object.entries(supplied)) {
      const account = readAccount(value)
      if (account) entries.push([id, account])
      else invalid = true
    }
  if (invalid) warnWorker({ kind: 'provider_accounts_invalid' })
  return {
    ...Object.fromEntries(entries),
    [DEFAULT_PROVIDER_ACCOUNT]: boatAccount(env.BOAT_API_KEY, env.BOAT_ORG_ID),
  }
}

export function configuredProviderDiskLines(
  env: ProviderAccountEnvironment,
): ProviderDiskLines {
  const lines = new Map<string, ProviderDiskLine>()
  for (const [id, { diskLine }] of Object.entries(
    configuredProviderAccounts(env),
  )) {
    if (diskLine) lines.set(id, diskLine)
  }
  return lines
}

function boatAccount(
  apiKey: string,
  orgId: string,
): ProviderAccountConfiguration {
  return { kind: 'boat', apiKey, orgId, diskLine: BOAT_DISK_LINE }
}

function readAccount(value: unknown): ProviderAccountConfiguration | null {
  if (!isRecord(value) || typeof value.apiKey !== 'string' || !value.apiKey)
    return null
  if (value.kind === 'boat' && typeof value.orgId === 'string' && value.orgId)
    return boatAccount(value.apiKey, value.orgId)
  if (
    value.kind === 'e2b' &&
    typeof value.domain === 'string' &&
    validDomain(value.domain) &&
    typeof value.templateId === 'string' &&
    value.templateId
  )
    return {
      kind: 'e2b',
      apiKey: value.apiKey,
      domain: value.domain,
      templateId: value.templateId,
    }
  if (
    value.kind === 'instabox' &&
    typeof value.baseSnapshotId === 'string' &&
    validSnapshotId(value.baseSnapshotId)
  )
    return {
      kind: 'instabox',
      apiKey: value.apiKey,
      baseSnapshotId: value.baseSnapshotId,
    }
  return null
}

export function configuredProviderAccount(
  env: ProviderAccountEnvironment,
  accountId: string,
): ProviderAccountConfiguration {
  const accounts = configuredProviderAccounts(env)
  if (!Object.hasOwn(accounts, accountId))
    throw new ProviderAccountError(accountId)
  return accounts[accountId]
}

export class ProviderAccountError extends Error {
  readonly accountId: string

  constructor(accountId: string) {
    super('The sandbox provider account is not configured.')
    this.accountId = accountId
  }
}
