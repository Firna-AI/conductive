import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest'

import {
  previewPath,
  previewStatePath,
  type PreviewResponse,
} from '../../src/shared/previews'
import { isFeatureWorkspacePath } from '../features/paths'
import { openPreview } from './stream-test-support'
import { createToolsHarness, type ToolsHarness } from './test-support'

let harness: ToolsHarness
beforeAll(async () => {
  harness = await createToolsHarness()
})
beforeEach(async () => {
  await harness.resetTools()
})
afterAll(async () => {
  await harness.dispose()
})

it('gives an open preview, the port of an ended preview, and 404 for a preview that the workspace never had', async () => {
  const setup = await openPreview(harness)
  const { preview }: PreviewResponse = await setup.response.json()
  const stateOf = async (id: string, init?: RequestInit) => {
    const response = await setup.handler.fetch(
      setup.request(previewStatePath(setup.orgId, setup.workspaceId, id), init),
    )
    const body: unknown = await response.json()
    return { status: response.status, body }
  }

  const open = await stateOf(preview.id)
  await setup.handler.fetch(
    setup.request(previewPath(setup.orgId, setup.workspaceId, preview.id), {
      method: 'DELETE',
      body: '{}',
    }),
  )
  const ended = await stateOf(preview.id)
  const unknown = await stateOf('preview-never')
  const write = await stateOf(preview.id, { method: 'DELETE', body: '{}' })

  expect({ open, ended, unknown: unknown.status, write: write.status }).toEqual(
    {
      open: { status: 200, body: { state: 'open', preview } },
      ended: { status: 200, body: { state: 'ended', port: 3000 } },
      unknown: 404,
      write: 404,
    },
  )
})

it('routes the state of one preview to the workspace features, and no other address under a preview', () => {
  const state = previewStatePath('acme', 'w1', 'p1')
  expect({
    state: isFeatureWorkspacePath(state),
    other: isFeatureWorkspacePath(`${previewPath('acme', 'w1', 'p1')}/other`),
  }).toEqual({ state: true, other: false })
})
