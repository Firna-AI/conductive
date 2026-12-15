import { describe, expect, it } from 'vitest'
import { answerPictureFiles } from './answer-picture-files'

const root = '/home/user/code/checkout'

describe('answerPictureFiles', () => {
  it.each([
    [
      'a relative path',
      '![Phone view](.context/after.png)',
      '.context/after.png',
      '.context/after.png',
    ],
    ['a path after ./', '![a](./shots/a.png)', './shots/a.png', 'shots/a.png'],
    [
      'an absolute path in the repository folder',
      `![a](${root}/.context/a.png)`,
      `${root}/.context/a.png`,
      '.context/a.png',
    ],
    [
      'a % escape',
      '![a](shots/my%20shot.png)',
      'shots/my%20shot.png',
      'shots/my shot.png',
    ],
    [
      'an address in angle brackets',
      '![a](<shots/my shot.png>)',
      'shots/my%20shot.png',
      'shots/my shot.png',
    ],
    ['a line target', '![a](shots/a.png#L3)', 'shots/a.png#L3', 'shots/a.png'],
    [
      'an SVG file with an upper-case extension',
      '![a](docs/flow.SVG)',
      'docs/flow.SVG',
      'docs/flow.SVG',
    ],
    ['a list item', '- ![a](shots/a.png)', 'shots/a.png', 'shots/a.png'],
    [
      'a list in a quote',
      '> 1. text\n>    - ![a](shots/a.png)',
      'shots/a.png',
      'shots/a.png',
    ],
    [
      'bold text',
      'See **the ![a](shots/a.png) view**',
      'shots/a.png',
      'shots/a.png',
    ],
  ])('reads the image in %s', (_case, text, address, path) => {
    expect(answerPictureFiles(text, root)).toEqual([{ address, path }])
  })

  it.each([
    ['a web address', '![a](https://example.com/shots/a.png)'],
    ['a link', '[a](shots/a.png)'],
    ['a heading', '# ![a](shots/a.png)'],
    ['a table cell', '| A |\n| - |\n| ![a](shots/a.png) |'],
    ['a code block', '```\n![a](shots/a.png)\n```'],
    ['inline code', '`![a](shots/a.png)`'],
    ['the label of a link', '[![a](shots/a.png)](https://example.com)'],
    ['the alt text of an image', '![b ![a](shots/a.png)](docs/flow.pdf)'],
    ['a file that is not a picture', '![a](docs/flow.pdf)'],
    ['a folder with the name of a picture', '![a](shots.png/)'],
    ['a path above the repository folder', '![a](../a.png)'],
    ['a path that leaves the repository folder', '![a](shots/../../a.png)'],
    ['an absolute path outside the repository folder', '![a](/etc/a.png)'],
    ['a path with a double quote', '![a](shots/"q".png)'],
    ['a NUL character', '![a](shots/a%00.png)'],
    ['a broken % escape', '![a](shots/%E0%A4.png)'],
    ['an empty address', '![a]()'],
  ])('names no picture file in %s', (_case, text) => {
    expect(answerPictureFiles(text, root)).toEqual([])
  })

  it('reads no absolute path without the repository folder', () => {
    expect(answerPictureFiles(`![a](${root}/shots/a.png)`, null)).toEqual([])
  })

  it('names each address once, in the order of the text', () => {
    const text = [
      '![one](shots/b.png) and ![two](shots/a.png)',
      '',
      '- ![again](shots/b.png)',
      `- ![same file](${root}/shots/a.png)`,
    ].join('\n')
    expect(answerPictureFiles(text, root)).toEqual([
      { address: 'shots/b.png', path: 'shots/b.png' },
      { address: 'shots/a.png', path: 'shots/a.png' },
      { address: `${root}/shots/a.png`, path: 'shots/a.png' },
    ])
  })
})
