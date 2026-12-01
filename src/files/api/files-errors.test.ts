import { expect, it } from 'vitest'
import { errorFromBody } from './files-errors'

const error = {
  code: 'file_too_large',
  sizeBytes: 10,
  limitBytes: 8,
}
const tooLarge = { kind: 'too-large', sizeBytes: 10, limitBytes: 8 }

it('keeps the filtered label and false file state of a size error', () => {
  expect(
    errorFromBody(413, {
      error: { ...error, displayPath: '[redacted].md', currentExists: false },
    }),
  ).toEqual({
    ...tooLarge,
    displayPath: '[redacted].md',
    currentExists: false,
  })
})

it('drops a malformed size error field and keeps the other field', () => {
  expect(
    errorFromBody(413, {
      error: { ...error, displayPath: 123, currentExists: true },
    }),
  ).toEqual({ ...tooLarge, currentExists: true })
  expect(
    errorFromBody(413, {
      error: { ...error, displayPath: '[redacted].md', currentExists: 'false' },
    }),
  ).toEqual({ ...tooLarge, displayPath: '[redacted].md' })
})
