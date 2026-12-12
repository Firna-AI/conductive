// @vitest-environment happy-dom

import { useEffect } from 'react'
import { expect, it, vi } from 'vitest'
import type { ChatMentions } from '../../../chat/mentions/MentionsContext'
import { FakeSkills } from '../../../chat/mentions/skills-test-kit'
import { filesFor, testNavigation } from '../../../files/files-test-kit'
import { pictureReply } from '../../../files/page/picture-reads.test-support'
import { FakeApiServer } from '../../../test-support/fake-api'
import { mount } from '../../../test-support/mount'
import { picturesRun, useMentions } from './chat-mentions'

it('offers one kept picture reader only while the sandbox runs', async () => {
  const files = filesFor(new FakeApiServer())
  const readFile = vi
    .spyOn(files.client, 'readFile')
    .mockResolvedValue(pictureReply('shot.png'))
  const navigation = testNavigation()
  const skillTabs = { open: () => undefined, href: () => '' }
  let current: ChatMentions | undefined
  function Probe(props: { context: Parameters<typeof useMentions>[0] }) {
    const mentions = useMentions(props.context, files, navigation, skillTabs)
    useEffect(() => {
      current = mentions
    }, [mentions])
    return null
  }
  const ready: Parameters<typeof useMentions>[0] = {
    skills: new FakeSkills(),
    viewport: 'desktop',
    sandbox: 'ready',
    panel: null,
    resumingAtOpen: false,
  }
  const view = await mount(<Probe context={ready} />)
  const pictures = current?.pictures
  expect(pictures).toEqual({
    read: expect.any(Function),
    readStored: expect.any(Function),
    close: expect.any(Function),
  })
  expect(
    await pictures?.read('shot.png', new AbortController().signal),
  ).toEqual({
    status: 'picture',
    address: 'data:image/png;base64,AA==',
  })

  const unavailable: Parameters<typeof useMentions>[0][] = [
    { ...ready, sandbox: 'stopped', panel: { problem: 'stopped' } },
    { ...ready, sandbox: 'starting', panel: { problem: 'starting' } },
    {
      ...ready,
      sandbox: 'error',
      panel: { problem: 'error', message: 'Start failed', firstStart: false },
    },
    { ...ready, panel: { problem: 'refused', reason: 'Start refused' } },
    { ...ready, resumingAtOpen: true },
  ]
  for (const context of unavailable) {
    await view.rerender(<Probe context={context} />)
    expect(current?.pictures, JSON.stringify(context)).toBeUndefined()
  }
  await view.rerender(null)
  await view.rerender(<Probe context={{ ...ready, viewport: 'phone' }} />)
  expect(current?.pictures).toBe(pictures)
  expect(
    await current?.pictures?.read('shot.png', new AbortController().signal),
  ).toEqual({ status: 'picture', address: 'data:image/png;base64,AA==' })
  expect(readFile).toHaveBeenCalledTimes(1)
})

it('counts the cloud computer as running for pictures only while it is ready, with no panel and no resume of the open', () => {
  const ready: Parameters<typeof picturesRun>[0] = {
    sandbox: 'ready',
    panel: null,
    resumingAtOpen: false,
  }
  const states: [string, Parameters<typeof picturesRun>[0]][] = [
    ['ready', ready],
    [
      'stopped',
      { ...ready, sandbox: 'stopped', panel: { problem: 'stopped' } },
    ],
    [
      'starting',
      { ...ready, sandbox: 'starting', panel: { problem: 'starting' } },
    ],
    [
      'failed start',
      {
        ...ready,
        sandbox: 'error',
        panel: { problem: 'error', message: 'Start failed', firstStart: false },
      },
    ],
    [
      'refused start',
      { ...ready, panel: { problem: 'refused', reason: 'No' } },
    ],
    ['resume of the open', { ...ready, resumingAtOpen: true }],
    ['archived', { ...ready, sandbox: 'archived' }],
  ]
  expect(
    Object.fromEntries(
      states.map(([name, state]) => [name, picturesRun(state)]),
    ),
  ).toEqual({
    ready: true,
    stopped: false,
    starting: false,
    'failed start': false,
    'refused start': false,
    'resume of the open': false,
    archived: false,
  })
})
