// @vitest-environment happy-dom
import { act, type ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ToolCall } from '../../shared/generated/ToolCall'
import type { ToolProgress } from '../../shared/generated/ToolProgress'
import type { WorkStep } from '../../shared/transcript/transcript-entries'
import toolGroup from '../../ui/components/chat/ToolGroup.module.css'
import progressStyles from '../../ui/components/chat/ToolProgress.module.css'
import { FAKE_TIME } from '../../test-support/fixtures/core'
import { holdAnimationFrames, mount, press } from '../../test-support/mount'
import { ChatClock, type Clock } from '../ui/clock'
import { ToolGroup } from './ToolGroup'
import { WorkFold } from './WorkFold'

afterEach(() => {
  vi.useRealTimers()
})

/** The time of the chat in these tests: 12m 3s after the sub-agent started. */
const startedAt = FAKE_TIME - 723_000
const fixedClock: Clock = { now: () => FAKE_TIME }

const task = 'Review the accessibility of the checkout form'

/** A call of the `Agent` tool, in `state`, with `progress` when given. */
function agentCall(
  state: ToolCall['state'],
  progress?: Partial<ToolProgress>,
  id = 'agent-1',
): ToolCall {
  const call: ToolCall = {
    id,
    kind: 'other',
    target: 'Agent',
    detail: task,
    omittedDetailBytes: 0,
    state,
  }
  if (!progress) return call
  return {
    ...call,
    progress: {
      steps: 14,
      activity: 'Reading src/app/checkout/AddressForm.tsx',
      startedAt,
      endedAt: null,
      ...progress,
    },
  }
}

/** A finished call with no progress, such as a read. */
const readCall: ToolCall = {
  id: 'read-1',
  kind: 'read',
  target: 'src/app/checkout/AddressForm.tsx',
  detail: null,
  omittedDetailBytes: 0,
  state: 'done',
}

/** The page of `element`, drawn once with the clock of the chat. */
function page(element: ReactNode, clock: Clock = fixedClock): HTMLElement {
  const root = document.createElement('div')
  root.innerHTML = renderToStaticMarkup(
    <ChatClock.Provider value={clock}>{element}</ChatClock.Provider>,
  )
  return root
}

/** The parts of each progress line, without the dots between them. */
function progressLines(root: ParentNode): string[][] {
  return Array.from(root.querySelectorAll(`.${progressStyles.line}`), (line) =>
    Array.from(
      line.querySelectorAll(':scope > span:not([aria-hidden])'),
      (part) => (part.textContent ?? '').trim(),
    ),
  )
}

/** The text of each call line of a list, without its progress line. */
function callLines(root: ParentNode): string[] {
  return Array.from(root.querySelectorAll(`li.${toolGroup.call}`), (call) => {
    const head = call.querySelector(`.${progressStyles.head}`) ?? call
    return Array.from(head.children, (part) => part.textContent ?? '')
      .filter((text) => text !== '')
      .join(' ')
  })
}

/** Whether the line of the fold shows a spinner. */
function foldSpins(root: ParentNode): boolean {
  return root.querySelector('summary [role="progressbar"]') !== null
}

describe('the progress line of a call', () => {
  it('gives the current step, the steps, and a clock that moves each second while the sub-agent works', async () => {
    holdAnimationFrames()
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
    let time = FAKE_TIME
    const { container } = await mount(
      <ChatClock.Provider value={{ now: () => time }}>
        <ToolGroup calls={[agentCall('running', {})]} open />
      </ChatClock.Provider>,
    )
    expect(progressLines(container)).toEqual([
      ['Reading src/app/checkout/AddressForm.tsx', '14 steps', '12m 3s'],
    ])
    time += 1_000
    await act(async () => {
      vi.advanceTimersByTime(1_000)
    })
    expect(progressLines(container)).toEqual([
      ['Reading src/app/checkout/AddressForm.tsx', '14 steps', '12m 4s'],
    ])
  })

  it('gives only the clock before the first step, and no line under a call without progress', () => {
    const root = page(
      <ToolGroup
        calls={[agentCall('running', { steps: 0, activity: null }), readCall]}
        open
      />,
    )
    expect({
      lines: progressLines(root),
      calls: callLines(root),
    }).toEqual({
      lines: [['12m 3s']],
      calls: [`Using Agent ${task}`, 'Read src/app/checkout/AddressForm.tsx'],
    })
  })

  it('gives the steps and the duration after the end, without the last step, and the call line keeps its ending', () => {
    const endedAt = startedAt + 1_648_000
    const root = page(
      <ToolGroup
        calls={[
          agentCall('failed', { endedAt }, 'failed'),
          agentCall('done', { steps: 1, endedAt }, 'done'),
        ]}
        open
      />,
    )
    expect({
      lines: progressLines(root),
      calls: callLines(root),
    }).toEqual({
      lines: [
        ['14 steps', '27m 28s'],
        ['1 step', '27m 28s'],
      ],
      calls: [`Used Agent ${task} Failed`, `Used Agent ${task}`],
    })
  })

  it('stops the clock at the end of the work while the call still runs', () => {
    const root = page(
      <ToolGroup
        calls={[agentCall('running', { endedAt: startedAt + 65_000 })]}
        open
      />,
    )
    expect(progressLines(root)).toEqual([['14 steps', '1m 5s']])
  })

  it('gives no duration for a call that ended before its work sent an end', () => {
    const root = page(
      <ToolGroup
        calls={[
          agentCall('stopped', {}, 'steps'),
          agentCall('stopped', { steps: 0 }, 'none'),
        ]}
        open
      />,
    )
    expect({
      lines: progressLines(root),
      calls: callLines(root),
    }).toEqual({
      lines: [['14 steps']],
      calls: [`Used Agent ${task} Stopped`, `Used Agent ${task} Stopped`],
    })
  })

  it('keeps the width of a short target whole, and of the first 16 characters of a long one', () => {
    const root = page(
      <ToolGroup calls={[agentCall('running', {}), readCall]} open />,
    )
    const targets = Array.from(
      root.querySelectorAll<HTMLElement>(`.${toolGroup.target}`),
      (target) => target.style.getPropertyValue('--target-whole'),
    )
    expect(targets).toEqual(['5ch', '16ch'])
  })

  it('shows the progress line in the folded work of an ended turn', async () => {
    const tool = agentCall('stopped', { endedAt: startedAt + 726_000 })
    const steps: WorkStep<ReactNode>[] = [
      {
        kind: 'item',
        item: { kind: 'tool', id: 'tool:agent', turnId: 't', tool },
      },
    ]
    const { container } = await mount(
      <ChatClock.Provider value={fixedClock}>
        <WorkFold steps={steps} />
      </ChatClock.Provider>,
    )
    const line = container.querySelector('summary')
    if (!line) throw new Error('The work has no fold line')
    await press(line)
    expect({
      lines: progressLines(container),
      calls: callLines(container),
    }).toEqual({
      lines: [['14 steps', '12m 6s']],
      calls: [`Used Agent ${task} Stopped`],
    })
  })
})

describe('the line of a run of tool calls', () => {
  it('shows a spinner while the run is folded and a call in it runs, and once the user opens it, only the spinner of each running call', async () => {
    holdAnimationFrames()
    const watch: ToolCall = {
      id: 'watch-1',
      kind: 'run',
      target: 'gh pr checks 482 --watch',
      detail: null,
      omittedDetailBytes: 0,
      state: 'running',
    }
    const { container } = await mount(
      <ChatClock.Provider value={fixedClock}>
        <ToolGroup
          calls={[readCall, agentCall('running', {}), watch]}
          open={false}
        />
      </ChatClock.Provider>,
    )
    const closed = foldSpins(container)
    const line = container.querySelector('summary')
    if (!line) throw new Error('The run has no fold line')
    await press(line)
    const spinning = Array.from(
      container.querySelectorAll('li'),
      (call) => call.querySelector('[role="progressbar"]') !== null,
    )
    expect({
      closed,
      open: foldSpins(container),
      calls: callLines(container),
      spinning,
    }).toEqual({
      closed: true,
      open: false,
      calls: [
        'Read src/app/checkout/AddressForm.tsx',
        `Using Agent ${task}`,
        'Running gh pr checks 482 --watch',
      ],
      spinning: [false, true, true],
    })
  })

  it('shows no spinner on a folded run whose calls ended', () => {
    const root = page(
      <ToolGroup
        calls={[readCall, agentCall('done', { endedAt: FAKE_TIME })]}
        open={false}
      />,
    )
    expect(foldSpins(root)).toBe(false)
  })
})
