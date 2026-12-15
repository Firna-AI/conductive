import { describe, expect, it } from 'vitest'
import {
  buildLineRanges,
  filterDiffSections,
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

  it('keeps the sections of the chosen files, with or without the a/ and b/ prefixes', () => {
    const rustSection = [
      'diff --git a/crates/x/src/lib.rs b/crates/x/src/lib.rs',
      '--- a/crates/x/src/lib.rs',
      '+++ b/crates/x/src/lib.rs',
      '@@ -1,0 +2 @@',
      '+fn added() {}',
      '',
    ].join('\n')
    const noPrefixSection = [
      'diff --git crates/y/src/main.rs crates/y/src/main.rs',
      '--- crates/y/src/main.rs',
      '+++ crates/y/src/main.rs',
      '@@ -4,0 +5 @@',
      '+let x = 1;',
      '',
    ].join('\n')
    const typescriptSection = [
      'diff --git a/src/a.ts b/src/a.ts',
      '--- a/src/a.ts',
      '+++ b/src/a.ts',
      '@@ -1,0 +2 @@',
      '+export {}',
      '',
    ].join('\n')
    const deletedSection = [
      'diff --git a/crates/z/src/old.rs b/crates/z/src/old.rs',
      '--- a/crates/z/src/old.rs',
      '+++ /dev/null',
      '@@ -1 +0,0 @@',
      '-fn old() {}',
      '',
    ].join('\n')
    const diff = [
      rustSection,
      typescriptSection,
      noPrefixSection,
      deletedSection,
    ].join('')

    expect(filterDiffSections(diff, (path) => path.endsWith('.rs'))).toBe(
      `${rustSection}${noPrefixSection}`,
    )
  })
})
