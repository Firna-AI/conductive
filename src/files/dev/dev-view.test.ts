import { expect, it } from 'vitest'
import { readView, viewQuery } from './dev-view'

const diff = { kind: 'diff', path: 'preview:notes.md' } as const

it.each([
  { name: 'Diff', tab: diff, value: 'diff:preview:notes.md' },
  {
    name: 'Preview',
    tab: { ...diff, mode: 'preview' },
    value: 'diff-preview:preview:notes.md',
  },
] as const)('keeps $name in the development address', ({ tab, value }) => {
  const view = readView(`?${new URLSearchParams({ tab: value })}`)
  const query = viewQuery({ ...view, active: tab })
  expect({
    active: view.active,
    written: new URLSearchParams(query).get('tab'),
  }).toStrictEqual({ active: tab, written: value })
})
