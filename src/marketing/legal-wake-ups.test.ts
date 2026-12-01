import { expect, it } from 'vitest'

import { privacyDocument } from './privacy'
import { termsDocument } from './terms'

it.each([termsDocument, privacyDocument])(
  '$title states the cancellation and delivery limits of a wake-up',
  (document) => {
    const wakeUp = document.sections
      .flatMap((section) => section.blocks)
      .flatMap((block) => (block.kind === 'list' ? block.items : [block.text]))
      .map((parts) =>
        parts
          .map((part) => (typeof part === 'string' ? part : part.text))
          .join(''),
      )
      .find((paragraph) => paragraph.startsWith('A wake-up lets an agent'))
    expect(wakeUp).toContain(
      'Members of an active org can cancel a pending wake-up in an unarchived workspace.',
    )
    expect(wakeUp).toContain(
      'If the workspace is still archived at that time, the wake-up starts no computer and no turn.',
    )
  },
)
