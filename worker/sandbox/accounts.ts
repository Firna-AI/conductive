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
 * programs go on at the resume. A Boat resume only sometimes gets the same
 * machine back, so each Boat stop is cold. Each kind must answer, so a new
 * kind fails the type check here.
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
 * storage a build shows. Instabox keeps the home folder on its grown `/data`
 * disk. Boat and E2B keep it on `/`, which a build can measure before Boat's
 * background restore of the home folder ends.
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
  SANDBOX_PROVIDER_SETTINGS?: string
  [key: `SANDBOX_PROVIDER_KEY_${string}`]: string | undefined
}

const SEPARATE_ACCOUNT_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export function configuredProviderAccounts(
  env: ProviderAccountEnvironment,
): ProviderAccountConfigurations {
  const legacy = readAccountMap(env.SANDBOX_PROVIDER_ACCOUNTS)
  const settings = readAccountMap(env.SANDBOX_PROVIDER_SETTINGS)
  let invalid = legacy === null || settings === null
  const accounts = new Map<string, ProviderAccountConfiguration>()
  for (const [id, value] of Object.entries(legacy ?? {})) {
    const account = readAccount(value)
    if (account) accounts.set(id, account)
    else invalid = true
  }
  const ids = new Set([...accounts.keys(), ...Object.keys(settings ?? {})])
  for (const id of ids) {
    if (id === DEFAULT_PROVIDER_ACCOUNT) continue
    const entry =
      settings && Object.hasOwn(settings, id) ? settings[id] : undefined
    const { account, invalid: invalidAccount } = readSeparateAccount(
      env,
      id,
      entry,
      accounts.get(id),
    )
    if (account) accounts.set(id, account)
    invalid ||= invalidAccount
  }
  if (invalid) warnWorker({ kind: 'provider_accounts_invalid' })
  accounts.set(
    DEFAULT_PROVIDER_ACCOUNT,
    boatAccount(env.BOAT_API_KEY, env.BOAT_ORG_ID),
  )
  return Object.fromEntries(accounts)
}

function readAccountMap(
  value: string | undefined,
): Record<string, unknown> | null {
  if (!value) return {}
  try {
    const map: unknown = JSON.parse(value)
    return isRecord(map) ? map : null
  } catch {
    return null
  }
}

function readSeparateAccount(
  env: ProviderAccountEnvironment,
  id: string,
  entry: unknown,
  legacy: ProviderAccountConfiguration | undefined,
): { account: ProviderAccountConfiguration | undefined; invalid: boolean } {
  if (!SEPARATE_ACCOUNT_ID.test(id))
    return { account: legacy, invalid: entry !== undefined }

  const suffix = id.toUpperCase().replaceAll('-', '_')
  const binding = env[`SANDBOX_PROVIDER_KEY_${suffix}`]
  const key = typeof binding === 'string' && binding ? binding : undefined
  const invalidKey = binding !== undefined && key === undefined
  const fallback = legacy && key ? { ...legacy, apiKey: key } : legacy
  if (entry === undefined) return { account: fallback, invalid: invalidKey }
  if (!isRecord(entry) || Object.hasOwn(entry, 'apiKey'))
    return { account: fallback, invalid: true }

  const account = readAccount({
    ...legacy,
    ...entry,
    apiKey: key ?? legacy?.apiKey,
  })
  if (!account || (legacy && !keepsAccountIdentity(legacy, account)))
    return { account: fallback, invalid: true }
  return { account, invalid: invalidKey }
}

function keepsAccountIdentity(
  legacy: ProviderAccountConfiguration,
  account: ProviderAccountConfiguration,
): boolean {
  switch (legacy.kind) {
    case 'boat':
      return account.kind === 'boat' && account.orgId === legacy.orgId
    case 'e2b':
      return account.kind === 'e2b' && account.domain === legacy.domain
    case 'instabox':
      return account.kind === 'instabox'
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
