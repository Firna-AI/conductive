import { describe, expect, it } from 'vitest'
import {
  buildLineRanges,
  formatMutationRanges,
  parseUnifiedDiff,
} from './diff.ts'

describe('mutation diff parsing', () => {
  it('keeps added lines and groups adjacent lines into ranges', () => {
    const diff = [
      'diff --git a/src/example.ts b/src/example.ts',
      '--- a/src/example.ts',
      '+++ b/src/example.ts',
      '@@ -1,4 +1,6 @@',
      ' line one',
      '-old line',
      '+new line',
      '+another line',
      ' line four',
      '@@ -10,0 +12,2 @@',
      '+separate one',
      '+separate two',
      'diff --git a/old.ts b/old.ts',
      '--- a/old.ts',
      '+++ /dev/null',
      '@@ -1,2 +0,0 @@',
      '-removed',
      '-also removed',
      '',
    ].join('\n')

    const files = parseUnifiedDiff(diff)
    expect(files).toEqual([
      { path: 'src/example.ts', changedLines: [2, 3, 12, 13] },
    ])
    expect(buildLineRanges(files)).toEqual([
      { path: 'src/example.ts', startLine: 2, endLine: 3 },
      { path: 'src/example.ts', startLine: 12, endLine: 13 },
    ])
    expect(formatMutationRanges(files)).toEqual([
      'src/example.ts:2-3',
      'src/example.ts:12-13',
    ])
  })
})
