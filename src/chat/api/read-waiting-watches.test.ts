import { expect, it } from 'vitest'
import type { SessionWatchWaiting } from '../../shared/generated/SessionWatchWaiting'
import { workspaceFixtures } from '../../test-support/fixtures/workspaces'
import { readSession } from './read-chat'

/** An open session record of the fixtures, which lists no watch. */
const session = workspaceFixtures().sessions.sessions[0]

const debounce: SessionWatchWaiting = {
  watchId: 'debounce-watch',
  watchedWorkspaceId: 'checkout-autocomplete',
  watchedSession: {
    id: 'debounce',
    link: 'https://app.example/orgs/acme/workspaces/checkout-autocomplete/sessions/debounce',
  },
  watchedTurnId: 'debounce-turn',
  createdAt: 1_800_000_000_000,
}
const cart: SessionWatchWaiting = {
  watchId: 'cart-watch',
  watchedWorkspaceId: 'fix-cart-flake',
  watchedSession: {
    id: 'debounce',
    link: 'https://app.example/orgs/acme/workspaces/fix-cart-flake/sessions/debounce',
  },
  watchedTurnId: 'cart-turn',
  createdAt: 1_800_000_006_000,
}

it('keeps the watches that wait in the order of the record', () => {
  const waiting = { ...session, waitingWatches: [debounce, cart] }
  expect(readSession(waiting)).toStrictEqual(waiting)
})

it('reads a record without a readable list as a record with no watch that waits', () => {
  const lists: readonly unknown[] = [undefined, [], null, 'debounce-watch', {}]
  expect(
    lists.map((waitingWatches) => readSession({ ...session, waitingWatches })),
  ).toStrictEqual(lists.map(() => session))
})

it('leaves out each entry that it cannot read, and keeps the others and the record', () => {
  const unreadable: readonly unknown[] = [
    null,
    'cart-watch',
    { ...cart, watchId: 7 },
    { ...cart, watchedWorkspaceId: undefined },
    { ...cart, watchedSession: { id: 'debounce' } },
    { ...cart, watchedSession: null },
    { ...cart, watchedTurnId: null },
    { ...cart, createdAt: '2027-01-15' },
  ]
  expect(
    unreadable.map((entry) =>
      readSession({ ...session, waitingWatches: [debounce, entry] }),
    ),
  ).toStrictEqual(
    unreadable.map(() => ({ ...session, waitingWatches: [debounce] })),
  )
})
