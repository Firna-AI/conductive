import { describe, expect, it } from 'vitest'
import { typescriptWarnings } from './annotations.ts'
import { emptyLanguageResult, runIdentity, runWith } from './shared.ts'

describe('warning annotations', () => {
  it('escapes the file property and the message of each workflow command', () => {
    const run = runWith(runIdentity('base', 'head', {}), {
      ...emptyLanguageResult('typescript', 'complete'),
      missed: [
        {
          id: '1',
          file: 'src/a,b:c%d.ts',
          line: 7,
          mutator: 'Odd%Name\r\nNext',
          replacement: 'false',
        },
      ],
    })

    expect(typescriptWarnings(run)).toEqual([
      '::warning file=src/a%2Cb%3Ac%25d.ts,line=7::Missed mutation Odd%25Name%0D%0ANext',
    ])
  })
})
