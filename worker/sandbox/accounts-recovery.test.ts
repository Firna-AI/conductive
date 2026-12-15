import { afterEach, expect, it, vi } from 'vitest'

import { configuredProviderAccounts } from './accounts'

const boatDiskLine = { bytes: 72_000_000_000 }
const pinnedBoat = {
  kind: 'boat',
  apiKey: 'boat-key',
  orgId: 'boat-org',
  diskLine: boatDiskLine,
}
const redactedWarning = {
  kind: 'provider_accounts_invalid',
  message: 'Some sandbox provider accounts are not configured correctly.',
}
const e2b = {
  kind: 'e2b',
  apiKey: 'legacy-key',
  domain: 'e2b.app',
  templateId: 'template',
}
const instabox = {
  kind: 'instabox',
  apiKey: 'legacy-key',
  baseSnapshotId: 'sn_base',
}
const boat = { kind: 'boat', apiKey: 'legacy-key', orgId: 'org-legacy' }
const separate = { kind: 'instabox', baseSnapshotId: 'sn_new' }
const dedicated = { SANDBOX_PROVIDER_KEY_EXTRA: 'dedicated-key' }

interface RecoveryCase {
  readonly name: string
  /** The combined secret. A string is its text, and each other value its JSON. */
  readonly accounts?: unknown
  /** The settings. A string is their text, and each other value their JSON. */
  readonly settings?: unknown
  readonly keys?: Readonly<Record<string, string>>
  /** The configured accounts other than `boat`. */
  readonly expected: Readonly<Record<string, unknown>>
}

function text(value: unknown): string | undefined {
  if (value === undefined || typeof value === 'string') return value
  return JSON.stringify(value)
}

afterEach(() => vi.restoreAllMocks())

// Each case has one invalid input, so each case needs the one redacted warning.
it.each<RecoveryCase>([
  // Bad settings for one account must leave its rotated key and valid
  // settings for the other accounts in use.
  {
    name: 'applies valid sibling entries beside an invalid settings entry',
    accounts: { e2b, instabox },
    settings: {
      e2b: { domain: 'e2b.example', templateId: 'template-2' },
      instabox: { baseSnapshotId: 'sn_base_2' },
      extra: separate,
    },
    keys: { ...dedicated, SANDBOX_PROVIDER_KEY_E2B: 'e2b-current-key' },
    expected: {
      e2b: { ...e2b, apiKey: 'e2b-current-key' },
      instabox: { ...instabox, baseSnapshotId: 'sn_base_2' },
      extra: { ...separate, apiKey: 'dedicated-key' },
    },
  },
  // Breaks: an entry moves an account of the combined secret to another
  // provider account, gives its key, skips a field check, or a part of an
  // invalid entry still applies.
  {
    name: 'keeps the legacy entry when its settings entry changes the kind',
    accounts: { extra: e2b },
    settings: { extra: { kind: 'instabox', baseSnapshotId: 'sn_moved' } },
    expected: { extra: e2b },
  },
  {
    name: 'keeps the legacy entry when its settings entry changes the Boat orgId',
    accounts: { extra: boat },
    settings: { extra: { orgId: 'org-moved' } },
    expected: { extra: { ...boat, diskLine: boatDiskLine } },
  },
  {
    name: 'keeps the legacy entry when its settings entry holds an apiKey',
    accounts: { extra: instabox },
    settings: {
      extra: { baseSnapshotId: 'sn_base_2', apiKey: 'settings-key' },
    },
    expected: { extra: instabox },
  },
  {
    name: 'keeps the legacy entry when its settings entry has an unsafe base snapshot ID',
    accounts: { extra: instabox },
    settings: { extra: { baseSnapshotId: '../sn_base' } },
    expected: { extra: instabox },
  },
  {
    name: 'keeps the legacy entry when its settings entry is not an object',
    accounts: { extra: e2b },
    settings: { extra: null },
    expected: { extra: e2b },
  },
  // Breaks: an ID of another form gets settings, or an empty key secret
  // replaces the key of the combined secret.
  {
    name: 'keeps a legacy account whose ID has another form without its settings entry',
    accounts: { extra_one: e2b },
    settings: { extra_one: { templateId: 'template-2' } },
    expected: { extra_one: e2b },
  },
  {
    name: 'keeps the legacy key and applies valid settings when the key secret is empty',
    accounts: { extra: e2b },
    settings: { extra: { templateId: 'template-2' } },
    keys: { SANDBOX_PROVIDER_KEY_EXTRA: '' },
    expected: { extra: { ...e2b, templateId: 'template-2' } },
  },
  // Breaks: a new account works without a complete entry and its own
  // nonempty key, with a key from the settings, or with an ID whose key
  // secret name another ID can share.
  {
    name: 'leaves out a new account without its key secret',
    settings: { extra: separate },
    expected: {},
  },
  {
    name: 'leaves out a new account with an incomplete settings entry',
    settings: { extra: { kind: 'e2b', domain: 'e2b.app' } },
    keys: dedicated,
    expected: {},
  },
  {
    name: 'leaves out a new account whose settings entry holds an apiKey',
    settings: { extra: { ...separate, apiKey: 'settings-key' } },
    keys: dedicated,
    expected: {},
  },
  {
    name: 'leaves out a new account whose ID has an uppercase letter',
    settings: { Extra: separate },
    keys: dedicated,
    expected: {},
  },
  {
    name: 'leaves out a new account whose ID has an underscore',
    settings: { extra_one: separate },
    keys: { SANDBOX_PROVIDER_KEY_EXTRA_ONE: 'dedicated-key' },
    expected: {},
  },
  {
    name: 'leaves out a new account whose ID has two hyphens together',
    settings: { 'extra--one': separate },
    keys: { SANDBOX_PROVIDER_KEY_EXTRA__ONE: 'dedicated-key' },
    expected: {},
  },
  // Breaks: malformed text of one input removes the accounts of the others.
  {
    name: 'keeps the legacy accounts when the settings are not JSON',
    accounts: { extra: e2b },
    settings: '{"extra":',
    expected: { extra: e2b },
  },
  {
    name: 'still applies a key secret alone when the settings are not JSON',
    accounts: { extra: e2b },
    settings: '{"extra":',
    keys: dedicated,
    expected: { extra: { ...e2b, apiKey: 'dedicated-key' } },
  },
  {
    name: 'keeps the separate accounts when the combined secret is not JSON',
    accounts: '{sensitive-invalid-key',
    settings: { extra: separate },
    keys: dedicated,
    expected: { extra: { ...separate, apiKey: 'dedicated-key' } },
  },
])('$name', ({ accounts, settings, keys, expected }) => {
  const warning = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const env = {
    BOAT_API_KEY: 'boat-key',
    BOAT_ORG_ID: 'boat-org',
    ...keys,
    SANDBOX_PROVIDER_ACCOUNTS: text(accounts),
    SANDBOX_PROVIDER_SETTINGS: text(settings),
  }

  expect(configuredProviderAccounts(env)).toEqual({
    boat: pinnedBoat,
    ...expected,
  })
  expect(warning.mock.calls).toEqual([[redactedWarning]])
})
