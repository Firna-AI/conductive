import { describe, expect, it } from 'vitest'
import { chooseRelatedTests } from './test-choice.ts'

describe('related test choice', () => {
  it('walks importers in nearest-path order and caps the selected files', () => {
    const changed = ['src/feature.ts']
    const tests = Array.from(
      { length: 42 },
      (_, index) => `src/near/test-${String(index).padStart(2, '0')}.test.ts`,
    )
    const graph = new Map<string, readonly string[]>([
      [
        'src/feature.ts',
        [
          'src/near/test-00.test.ts',
          'src/near/test-01.test.ts',
          'src/bridge.ts',
        ],
      ],
      ['src/bridge.ts', tests.slice(2)],
    ])

    const choice = chooseRelatedTests(changed, tests, graph, 40)

    expect(choice.relatedCount).toBe(42)
    expect(choice.selected).toHaveLength(40)
    expect(choice.selected.slice(0, 3)).toEqual([
      'src/near/test-00.test.ts',
      'src/near/test-01.test.ts',
      'src/near/test-02.test.ts',
    ])
    expect(choice.selected).not.toContain('src/bridge.ts')
  })
})
