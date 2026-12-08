import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { rootProject } from './projects.ts'
import { chooseRelatedTests, workerRuntimeFiles } from './test-choice.ts'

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

  it('takes fewer import steps first, then the nearest folder, then the name', () => {
    const changed = ['src/chat/rows/feature.ts']
    const tests = [
      'src/other/aaa.test.ts',
      'src/chat/mmm.test.ts',
      'src/chat/rows/zzz.test.ts',
      'src/chat/rows/near.test.ts',
    ]
    const graph = new Map<string, readonly string[]>([
      [
        'src/chat/rows/feature.ts',
        [
          'src/other/aaa.test.ts',
          'src/chat/mmm.test.ts',
          'src/chat/rows/zzz.test.ts',
          'src/chat/rows/helper.ts',
        ],
      ],
      ['src/chat/rows/helper.ts', ['src/chat/rows/near.test.ts']],
    ])

    expect(chooseRelatedTests(changed, tests, graph, 40).selected).toEqual([
      'src/chat/rows/zzz.test.ts',
      'src/chat/mmm.test.ts',
      'src/other/aaa.test.ts',
      'src/chat/rows/near.test.ts',
    ])
  })

  it('keeps a nearest test of each changed file within the cap of 40, in either order of the files', () => {
    const aTests = Array.from(
      { length: 45 },
      (_, index) => `src/a/t${String(index).padStart(2, '0')}.test.ts`,
    )
    const tests = [...aTests, 'src/b/b.test.ts']
    const graph = new Map<string, readonly string[]>([
      ['src/a/a.ts', aTests],
      ['src/b/b.ts', ['src/b/b.test.ts']],
    ])

    for (const changed of [
      ['src/a/a.ts', 'src/b/b.ts'],
      ['src/b/b.ts', 'src/a/a.ts'],
    ]) {
      const choice = chooseRelatedTests(changed, tests, graph)
      expect([...choice.selected].sort(), changed.join(', ')).toEqual([
        ...aTests.slice(0, 39),
        'src/b/b.test.ts',
      ])
      expect(choice.relatedCount).toBe(46)
    }
  })

  it('first takes the test that is a nearest test of the most changed files, and breaks a tie by the folder of the file that it serves', () => {
    const changed = ['src/x/x.ts', 'src/y/y.ts', 'src/z/z.ts']
    const tests = [
      'src/x/x.test.ts',
      'src/y/y.test.ts',
      'src/z/z.test.ts',
      'src/x/a-z.test.ts',
      'src/shared.test.ts',
    ]
    const graph = new Map<string, readonly string[]>([
      ['src/x/x.ts', ['src/x/x.test.ts', 'src/shared.test.ts']],
      ['src/y/y.ts', ['src/y/y.test.ts', 'src/shared.test.ts']],
      ['src/z/z.ts', ['src/x/a-z.test.ts', 'src/z/z.test.ts']],
    ])

    const choice = chooseRelatedTests(changed, tests, graph, 2)

    expect(choice.selected).toEqual(['src/shared.test.ts', 'src/z/z.test.ts'])
    expect(choice.relatedCount).toBe(5)
  })

  it('then gives each changed file its next nearest test in turn until the cap', () => {
    const changed = ['src/a/a.ts', 'src/b/b.ts']
    const aTests = ['src/a/a1.test.ts', 'src/a/a2.test.ts', 'src/a/a3.test.ts']
    const bTests = ['src/b/b1.test.ts', 'src/b/b2.test.ts', 'src/b/b3.test.ts']
    const graph = new Map<string, readonly string[]>([
      ['src/a/a.ts', aTests],
      ['src/b/b.ts', bTests],
    ])

    expect(
      chooseRelatedTests(changed, [...aTests, ...bTests], graph, 4).selected,
    ).toEqual([
      'src/a/a1.test.ts',
      'src/b/b1.test.ts',
      'src/a/a2.test.ts',
      'src/b/b2.test.ts',
    ])
  })
})

describe('Worker runtime files', () => {
  it('holds each Worker runtime entry and each file that it imports, directly or through other files', async () => {
    const root = await mkdtemp(join(tmpdir(), 'mutation-runtime-'))
    const files: Record<string, string> = {
      'worker/index.ts': "import { app } from './app.ts'\nexport default app\n",
      'worker/app.ts': "export { api as app } from '../src/shared/api'\n",
      'src/shared/api.ts': 'export const api = 1\n',
      'src/chat/rows.ts': "import { api } from '../shared/api.ts'\n",
      'worker/chat/rows-entry.test-support.ts': "import './lib.ts'\n",
      'worker/chat/lib.ts': 'export {}\n',
      'worker/chat/other.ts': 'export {}\n',
    }
    try {
      for (const [path, text] of Object.entries(files)) {
        await mkdir(dirname(join(root, path)), { recursive: true })
        await writeFile(join(root, path), text)
      }

      expect([...workerRuntimeFiles(rootProject(root))].sort()).toEqual([
        'src/shared/api.ts',
        'worker/app.ts',
        'worker/chat/lib.ts',
        'worker/chat/rows-entry.test-support.ts',
        'worker/index.ts',
      ])
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  })
})
