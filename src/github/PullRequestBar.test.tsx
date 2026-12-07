import { expect, it } from 'vitest'
import type { BannerState } from '../shared/github'
import { FAKE_TIME } from '../test-support/fixtures/core'
import { ChecksActions } from './BarButtons'
import { MASKED_BASE, MASKED_HEAD } from '../test-support/fixtures/masked-paths'
import type { CommandKeyOf } from './barKeys'
import type { BarInput } from './barView'
import { readBannerResponse } from './githubParse'
import type { GitHubFeed } from './githubStore'
import { PullRequestBar } from './PullRequestBar'
import {
  branchFeed,
  buttonsIn,
  controlsOf,
  linksIn,
  readyFeed,
  render,
  snapshotOf,
  textOf,
} from './test-kit'

const pullUrl = 'https://github.com/acme/storefront/pull/482'

function renderBar(
  github: GitHubFeed,
  input: Partial<Omit<BarInput, 'snapshot'>> = {},
): string {
  return render(
    <PullRequestBar
      controls={controlsOf(github, input)}
      github={github}
      now={FAKE_TIME}
    />,
  )
}

it('offers Create PR for a branch with commits or local work, and no link to GitHub without a pull request', () => {
  const noWrite = {
    capabilities: {
      status: 'ready',
      capabilities: { canWrite: false, mergeMethod: null },
    },
  } satisfies Partial<BarInput>
  const bars = [
    renderBar(branchFeed('none')),
    renderBar(branchFeed('none'), noWrite),
    renderBar(branchFeed('no-commits')),
    renderBar(branchFeed('no-commits'), { localWork: 'changes' }),
  ]

  expect(
    bars.map((html) => ({
      text: textOf(html),
      links: linksIn(html),
      buttons: buttonsIn(html),
    })),
  ).toEqual([
    {
      text: 'calummoore/checkout-autocomplete main Create PR',
      links: [],
      buttons: ['Create PR'],
    },
    {
      text: 'calummoore/checkout-autocomplete main No pull request yet',
      links: [],
      buttons: [],
    },
    {
      text: 'calummoore/checkout-autocomplete main No commits yet',
      links: [],
      buttons: [],
    },
    {
      text: 'calummoore/checkout-autocomplete main Create PR',
      links: [],
      buttons: ['Create PR'],
    },
  ])
})

it('names the branch and its target by the labels that hide a secret value, in the words and the tooltips of the bar', () => {
  const masked = (state: BannerState) => {
    const snapshot = snapshotOf(state)
    const banner = { ...snapshot.banner, ...MASKED_HEAD, ...MASKED_BASE }
    return readyFeed({ ...snapshot, banner })
  }
  const shown = (html: string) => ({
    text: textOf(html),
    titles: [...html.matchAll(/title="([^"]*)"/g)].map(([, title]) =>
      textOf(title),
    ),
    secret: html.includes('acme-7f3k'),
  })
  const noRight = {
    outcome: { kind: 'merge-refused', reason: 'merge-no-right' },
  } satisfies Partial<BarInput>
  const number = 'Open pull request #482 on GitHub'

  expect({
    none: shown(renderBar(masked('none'))),
    merged: shown(renderBar(masked('merged'))),
    conflict: shown(renderBar(masked('conflict'))),
    noRight: shown(renderBar(masked('ready-to-merge'), noRight)),
  }).toEqual({
    none: {
      text: 'calummoore/checkout-[redacted] release/[redacted] Create PR',
      titles: ['calummoore/checkout-[redacted]', 'release/[redacted]'],
      secret: false,
    },
    merged: {
      text: '#482 Merged into release/[redacted] just now Continue Archive',
      titles: [number, 'Merged into release/[redacted]', 'just now'],
      secret: false,
    },
    conflict: {
      text: '#482 Merge conflict with release/[redacted] Resolve conflicts',
      titles: [number, 'Merge conflict', 'with release/[redacted]'],
      secret: false,
    },
    noRight: {
      text: "#482 Ready to merge Approved Not merged: your GitHub access doesn't allow merges into release/[redacted].",
      titles: [number, 'Ready to merge', 'Approved'],
      secret: false,
    },
  })
})

it('links the number of the pull request to GitHub in each state, in place of a separate link, beside the main action of a member with write access', () => {
  const states = [
    'checks-running',
    'checks-failed',
    'ready-to-merge',
    'merged',
    'conflict',
    'changes-requested',
    'draft',
    'closed',
    'blocked',
  ] as const
  const github = [{ text: '#482', href: pullUrl }]

  expect(
    renderBar(readyFeed(snapshotOf('ready-to-merge'))).match(
      /aria-label="Open pull request #482 on GitHub"/g,
    ),
  ).toHaveLength(1)
  expect(
    states.map((state) => {
      const html = renderBar(readyFeed(snapshotOf(state)))
      return { state, links: linksIn(html), buttons: buttonsIn(html) }
    }),
  ).toEqual([
    { state: 'checks-running', links: github, buttons: [] },
    { state: 'checks-failed', links: github, buttons: ['Fix checks'] },
    { state: 'ready-to-merge', links: github, buttons: ['Squash and merge'] },
    { state: 'merged', links: github, buttons: ['Continue', 'Archive'] },
    { state: 'conflict', links: github, buttons: ['Resolve conflicts'] },
    {
      state: 'changes-requested',
      links: github,
      buttons: ['Address review'],
    },
    { state: 'draft', links: github, buttons: ['Ready for review'] },
    { state: 'closed', links: github, buttons: [] },
    { state: 'blocked', links: github, buttons: [] },
  ])
})

it('shows Merging on the running merge, and a refusal as one alert line under the bar with Open on GitHub', () => {
  const ready = readyFeed(snapshotOf('ready-to-merge'))
  const merging = renderBar(ready, { outcome: { kind: 'merging' } })
  const refused = renderBar(ready, {
    outcome: { kind: 'merge-refused', reason: 'merge-refused' },
  })
  const waits = renderBar(readyFeed(snapshotOf('merged')), { turnRuns: true })

  expect({
    merging: buttonsIn(merging),
    refused: {
      alert: /role="alert"[^>]*>[\s\S]*GitHub refused the merge\./.test(
        refused,
      ),
      links: linksIn(refused),
    },
    waits: {
      status: /role="status"/.test(waits),
      text: textOf(waits).includes('Continue waits for the agent to finish.'),
    },
  }).toEqual({
    merging: ['Merging'],
    refused: {
      alert: true,
      links: [
        { text: '#482', href: pullUrl },
        { text: 'Open on GitHub', href: pullUrl },
      ],
    },
    waits: { status: true, text: true },
  })
})

it('names the key of the command of each button and of the number in its tooltip, only while the button takes a click', () => {
  // The app gives each key. Here each tooltip names its command instead.
  const keyOf: CommandKeyOf = (command, label) => ({
    title: `${label} (${command})`,
    aria: command,
  })
  const merged = readyFeed(snapshotOf('merged'))
  const tooltips = (input: Partial<Omit<BarInput, 'snapshot'>>) => {
    const html = render(
      <PullRequestBar
        controls={controlsOf(merged, input)}
        github={merged}
        keyOf={keyOf}
        now={FAKE_TIME}
      />,
    )
    const titles = [...html.matchAll(/title="([^"]*)"/g)].map(([, title]) =>
      textOf(title),
    )
    return titles.filter((title) => / \([a-z-]+\)$/.test(title))
  }
  const number = 'Open pull request #482 on GitHub (open-pull-request)'
  const continues = 'Continue (continue-after-merge)'
  const archive = 'Archive (archive-workspace)'

  expect({
    idle: tooltips({}),
    continuing: tooltips({ outcome: { kind: 'continuing' } }),
    waiting: tooltips({ turnRuns: true }),
    archiving: tooltips({ archiving: true }),
  }).toEqual({
    idle: [number, continues, archive],
    continuing: [number],
    waiting: [number, archive],
    archiving: [number, continues],
  })
})

it('says under the bar, and at the top of the Checks tab of a phone, that the base moved to the default branch, until a pull request opens', () => {
  const moved = 'calummoore/checkout-autocomplete'
  const line = `Now targets main, because the branch ${moved} is no longer on GitHub.`
  /** The bar and the top of the phone Checks tab of a banner reply. */
  const shown = (state: 'no-commits' | 'ready-to-merge') => {
    const { banner } = snapshotOf(state)
    const reply = readBannerResponse({
      banner: { ...banner, branch: 'calummoore/lisbon-7k2q', baseMoved: moved },
    })
    if (!reply) throw new Error('The banner reply did not read.')
    const github = readyFeed({
      banner: reply.banner,
      checks: snapshotOf(state).checks,
    })
    const controls = controlsOf(github)
    const bar = renderBar(github)
    const top = render(<ChecksActions controls={controls} />)
    return {
      bar: textOf(bar).includes(line),
      status: new RegExp(`role="status"[^>]*>[\\s\\S]*${line}`).test(bar),
      top: textOf(top).includes(line),
    }
  }

  expect({
    noPullRequest: shown('no-commits'),
    pullRequest: shown('ready-to-merge'),
  }).toEqual({
    noPullRequest: { bar: true, status: true, top: true },
    pullRequest: { bar: false, status: false, top: false },
  })
})
