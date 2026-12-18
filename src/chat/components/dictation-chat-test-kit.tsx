import type { ReactElement } from 'react'
import {
  accessibleName,
  byLabel,
  byRole,
  queryByRole,
} from '../../test-support/dom-queries'
import { transcriptionsPath } from '../../shared/transcriptions'
import { FakeApiServer } from '../../test-support/fake-api'
import { FAKE_IDS } from '../../test-support/fixtures/core'
import { asMessageField } from '../../test-support/message-field'
import { waitFor } from '../../test-support/mount'
import composerStyles from '../../ui/components/chat/Composer.module.css'
import { fakeDictation } from '../dictation/dictation-test-kit'
import { first, mountChat, second } from './tab-drag-test-kit'

// Mounts the chat of a workspace with two session tabs, whose composer
// dictates with the fake microphone, the clock, and the route of
// `fakeDictation`.

/** The spoken name of Stop at a time, such as "Stop recording, 0:12". */
export const stopAt = (time: string) => `Stop recording, ${time}`

/** A Firna button marks itself off with `aria-disabled`. */
export const isOff = (button: Element) =>
  button.getAttribute('aria-disabled') === 'true'

export async function mountDictatingChat(
  options: {
    viewport?: 'desktop' | 'mobile'
    types?: readonly string[]
    recorder?: false
    /** Puts the chat inside more providers, such as the Mac app. */
    wrap?: (chat: ReactElement) => ReactElement
  } = {},
) {
  const server = new FakeApiServer()
  const dictation = fakeDictation({ server, ...options })
  const wrap = options.wrap ?? ((chat: ReactElement) => chat)
  await mountChat({
    server,
    tabs: [first, second],
    viewport: options.viewport ?? 'desktop',
    wrap: (chat) => dictation.wrap(wrap(chat)),
  })
  const field = asMessageField(byLabel('Message'))
  const box = field.closest<HTMLElement>(`.${composerStyles.composer}`)
  if (!box) throw new Error('The field is not in a message box.')
  return {
    ...dictation,
    server,
    field,
    dictate: () => byRole('button', 'Dictate a message'),
    send: () => byRole('button', 'Send'),
    /** Whether the composer shows a button with this name. */
    shows: (name: string) => queryByRole('button', name, box) !== null,
    /** The names of the last buttons of the bar, in their order. */
    barEnd: (count: number) =>
      Array.from(box.querySelectorAll('[role="button"], button'), (button) =>
        accessibleName(button),
      ).slice(-count),
    /** Waits until the composer shows a button with this name. */
    until: (name: string) =>
      waitFor(() => queryByRole('button', name, box), `the button ${name}`),
    /** The number of recordings that the page sent to the route. */
    sent: () =>
      server.requests.filter(
        (request) =>
          new URL(request.url).pathname === transcriptionsPath(FAKE_IDS.org),
      ).length,
    /** Waits for the recording that reaches the route at `index`. */
    request: (index = 0) =>
      waitFor(() => dictation.requests[index], 'a recording at the route'),
  }
}
