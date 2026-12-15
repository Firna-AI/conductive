import { expect, it } from 'vitest'

import { readOutput } from './read-output'

it('keeps the optional progress of a tool event across the helper boundary', () => {
  const tool = {
    id: 'agent',
    kind: 'other',
    target: 'Agent',
    detail: 'Find tests',
    omittedDetailBytes: 0,
    state: 'running',
  }
  for (const event of [
    { type: 'tool', tool },
    {
      type: 'tool',
      tool: {
        ...tool,
        progress: {
          steps: 3,
          activity: 'Reading src/app.ts',
          startedAt: 1_000,
          endedAt: null,
        },
      },
    },
    {
      type: 'tool',
      tool: {
        ...tool,
        state: 'stopped',
        progress: {
          steps: 3,
          activity: null,
          startedAt: 1_000,
          endedAt: 9_000,
        },
      },
    },
  ]) {
    const output = { type: 'event', event }
    expect(readOutput(output)).toStrictEqual(output)
  }
})
