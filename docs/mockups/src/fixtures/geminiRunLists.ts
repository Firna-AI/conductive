/**
 * The run lists of an automation that runs a Gemini model of Antigravity
 * (Antigravity decision 10 D), beside the run lists of Claude and Codex.
 * The test fixtures of the app read `runLists`, whose runs the Worker knows
 * today, so the Gemini lists live here, and only the mockups read them.
 */

import { automations } from './automations'
import { runsOf, type RunTrigger, type ShownRun } from './automationRuns'
import { runListKeys, runLists } from './runLists'

const summary = automations['morning-summary']

const weekdays: RunTrigger = { kind: 'schedule', schedule: 'weekdays' }

/**
 * The runs of Morning summary before Cal moved it to Gemini 4 Neon. Claude
 * ran them, so they keep Claude.
 */
const claudeRuns: readonly ShownRun[] = runsOf(summary, [
  { key: 'weekdays-2', trigger: weekdays, state: 'archived', when: '1d' },
  { key: 'weekdays-1', trigger: weekdays, state: 'archived', when: '2d' },
])

/**
 * The run of 09:00 today on Gemini 4 Neon. The switch "Let turns that no
 * person typed use your Google sign-in" of Cal was off, so it failed at the
 * start, with no workspace.
 */
const failedGeminiRun: ShownRun = {
  key: 'weekdays-gemini',
  trigger: weekdays,
  state: 'failed',
  cause: 'google-turns',
  agent: 'antigravity',
  owner: summary.owner,
  when: '2h',
}

/**
 * The same run while Cal had no Google sign-in. The check of the login of
 * the owner failed it at the start, with no workspace.
 */
const noSignInGeminiRun: ShownRun = {
  key: 'weekdays-gemini-no-sign-in',
  trigger: weekdays,
  state: 'failed',
  cause: 'agent-login',
  agent: 'antigravity',
  owner: summary.owner,
  when: '2h',
}

/** Every run list that the Runs list can show, newest first. */
export const shownRunListKeys = [
  ...runListKeys,
  'gemini-no-sign-in',
  'gemini-off',
  'gemini-on',
] as const

export type ShownRunListKey = (typeof shownRunListKeys)[number]

export const shownRunLists: Readonly<
  Record<ShownRunListKey, readonly ShownRun[]>
> = {
  ...runLists,
  /** The Gemini run that failed without a Google sign-in, then Claude runs. */
  'gemini-no-sign-in': [noSignInGeminiRun, ...claudeRuns],
  /** The failed Gemini run, then the older Claude runs. */
  'gemini-off': [failedGeminiRun, ...claudeRuns],
  /** After Cal turned the switch on, Run now starts a Gemini run. */
  'gemini-on': [
    {
      key: 'run-now-gemini',
      trigger: { kind: 'run-now' },
      state: 'starting',
      agent: 'antigravity',
      owner: summary.owner,
      when: 'now',
    },
    failedGeminiRun,
    ...claudeRuns,
  ],
}
