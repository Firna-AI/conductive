import { describe, expect, test } from 'vitest'
import type { WorkspaceState } from '../../shared/generated/WorkspaceState'
import { mayRestartSoftware } from './restart-access'

/**
 * Restart shows in ready, working, needs input, and unread, as
 * docs/protocol/restart-the-software.md says. Each other state keeps its
 * own bar or has no running software.
 */
const mayRestartIn: ReadonlyArray<readonly [WorkspaceState, boolean]> = [
  ['ready', true],
  ['working', true],
  ['input', true],
  ['unread', true],
  ['starting', false],
  ['stopped', false],
  ['error', false],
  ['archived', false],
]

const answers = (readOnly: boolean) =>
  Object.fromEntries(
    mayRestartIn.map(([state]) => [state, mayRestartSoftware(readOnly, state)]),
  )

describe('who may restart the cloud computer of a workspace', () => {
  test('a member may restart while the software runs, also while an agent works', () => {
    expect(answers(false)).toEqual(Object.fromEntries(mayRestartIn))
  })

  test('a read-only viewer may restart in no state', () => {
    expect(answers(true)).toEqual(
      Object.fromEntries(mayRestartIn.map(([state]) => [state, false])),
    )
  })
})
