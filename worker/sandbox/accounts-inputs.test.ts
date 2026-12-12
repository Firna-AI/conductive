import { afterEach, expect, it, vi } from 'vitest'

import { configuredProviderAccounts } from './accounts'

const boatDiskLine = { bytes: 72_000_000_000 }
const pinned = { BOAT_API_KEY: 'boat-key', BOAT_ORG_ID: 'boat-org' }
const pinnedBoat = {
  kind: 'boat',
  apiKey: 'boat-key',
  orgId: 'boat-org',
  diskLine: boatDiskLine,
}
const legacyE2b = {
  kind: 'e2b',
  apiKey: 'e2b-legacy-key',
  domain: 'e2b.app',
  templateId: 'e2b-template',
}
const legacyInstabox = {
  kind: 'instabox',
  apiKey: 'instabox-legacy-key',
  baseSnapshotId: 'sn_base',
}

afterEach(() => vi.restoreAllMocks())

// Breaks: the reader ignores the settings and the key secrets, or it drops
// the deployed account of the combined secret beside them. The ID `e2b-eu`
// checks the key name: uppercase, with each hyphen changed to an underscore.
it('configures separate accounts beside the accounts of the combined secret', () => {
  const warning = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const env = {
    ...pinned,
    SANDBOX_PROVIDER_ACCOUNTS: JSON.stringify({ e2b: legacyE2b }),
    SANDBOX_PROVIDER_SETTINGS: JSON.stringify({
      instabox: { kind: 'instabox', baseSnapshotId: 'sn_instabox' },
      'e2b-eu': {
        kind: 'e2b',
        domain: 'eu.e2b.test',
        templateId: 'eu-template',
      },
    }),
    SANDBOX_PROVIDER_KEY_INSTABOX: 'instabox-key',
    SANDBOX_PROVIDER_KEY_E2B_EU: 'e2b-eu-key',
  }

  expect(configuredProviderAccounts(env)).toEqual({
    boat: pinnedBoat,
    e2b: legacyE2b,
    instabox: {
      kind: 'instabox',
      apiKey: 'instabox-key',
      baseSnapshotId: 'sn_instabox',
    },
    'e2b-eu': {
      kind: 'e2b',
      apiKey: 'e2b-eu-key',
      domain: 'eu.e2b.test',
      templateId: 'eu-template',
    },
  })
  expect(warning.mock.calls).toEqual([])
})

// Breaks: a settings entry of an account of the combined secret must be
// complete, needs a new key, or loses the key of the combined secret. The
// `e2b` and `boat-second` entries repeat their kind, domain, and orgId, as
// the steps that move an account out of the combined secret do.
it('changes the image of an account of the combined secret with a settings entry alone', () => {
  const warning = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const second = { kind: 'boat', apiKey: 'second-legacy-key', orgId: 'org-2' }
  const env = {
    ...pinned,
    SANDBOX_PROVIDER_ACCOUNTS: JSON.stringify({
      e2b: legacyE2b,
      instabox: legacyInstabox,
      'boat-second': second,
    }),
    SANDBOX_PROVIDER_SETTINGS: JSON.stringify({
      e2b: { kind: 'e2b', domain: 'e2b.app', templateId: 'e2b-template-2' },
      instabox: { baseSnapshotId: 'sn_base_2' },
      'boat-second': { kind: 'boat', orgId: 'org-2' },
    }),
  }

  expect(configuredProviderAccounts(env)).toEqual({
    boat: pinnedBoat,
    e2b: {
      kind: 'e2b',
      apiKey: 'e2b-legacy-key',
      domain: 'e2b.app',
      templateId: 'e2b-template-2',
    },
    instabox: {
      kind: 'instabox',
      apiKey: 'instabox-legacy-key',
      baseSnapshotId: 'sn_base_2',
    },
    'boat-second': {
      kind: 'boat',
      apiKey: 'second-legacy-key',
      orgId: 'org-2',
      diskLine: boatDiskLine,
    },
  })
  expect(warning.mock.calls).toEqual([])
})

// Breaks: a key secret does not replace the key of the combined secret, or a
// key secret reaches an ID of another form. `e2b_eu` has no key secret name,
// so the key secret of `e2b-eu` must not reach it.
it('replaces the key of an account of the combined secret with its key secret alone', () => {
  const warning = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const otherForm = {
    kind: 'e2b',
    apiKey: 'eu-legacy-key',
    domain: 'eu.e2b.test',
    templateId: 'eu-template',
  }
  const env = {
    ...pinned,
    SANDBOX_PROVIDER_ACCOUNTS: JSON.stringify({
      e2b: legacyE2b,
      e2b_eu: otherForm,
    }),
    SANDBOX_PROVIDER_KEY_E2B: 'e2b-new-key',
    SANDBOX_PROVIDER_KEY_E2B_EU: 'e2b-eu-key',
  }

  expect(configuredProviderAccounts(env)).toEqual({
    boat: pinnedBoat,
    e2b: {
      kind: 'e2b',
      apiKey: 'e2b-new-key',
      domain: 'e2b.app',
      templateId: 'e2b-template',
    },
    e2b_eu: otherForm,
  })
  expect(warning.mock.calls).toEqual([])
})

// Breaks: the reader lists the env, checks it with `in`, or copies it to find
// an input. A workspace object gives its controller such an env: each read
// sees the live env, but its own keys are those of a copy from the start of
// the object, and tests add env values after that start.
it('reads the inputs by their exact names from a live env that does not list them', () => {
  const warning = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const live = { ...pinned }
  const env = new Proxy(
    { ...live },
    { get: (_copy, name) => Reflect.get(live, name) },
  )
  Object.assign(live, {
    SANDBOX_PROVIDER_SETTINGS: JSON.stringify({
      instabox: { kind: 'instabox', baseSnapshotId: 'sn_instabox' },
    }),
    SANDBOX_PROVIDER_KEY_INSTABOX: 'instabox-key',
  })

  expect(configuredProviderAccounts(env)).toEqual({
    boat: pinnedBoat,
    instabox: {
      kind: 'instabox',
      apiKey: 'instabox-key',
      baseSnapshotId: 'sn_instabox',
    },
  })
  expect(warning.mock.calls).toEqual([])
})
