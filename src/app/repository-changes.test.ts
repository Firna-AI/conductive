import { expect, it } from 'vitest'

import type { ImageBuild } from '../shared/org-settings'
import { buildOf, changed, imageBuilds } from '../shell/settings/test-builds'
import { repositoryChangesOf } from './repository-changes'

const added = { addedRepositories: [changed('admin-dashboard')] }
const removed = { removedRepositories: [changed('marketing-site')] }
const running = buildOf('add', 'running', 60_000)
const switchBuild: ImageBuild = { ...running, takesSavedChanges: false }

it('waits for the build that runs only when that build takes the saved changes', () => {
  const waitOf = (builds: readonly ImageBuild[], changes: object) =>
    repositoryChangesOf({
      ...imageBuilds(builds, changes),
      builds: [...builds],
    })?.wait
  expect({
    building: waitOf([running], added),
    switchBuild: waitOf([switchBuild], added),
    removalDuringBuild: waitOf([running], removed),
    failed: waitOf([buildOf('add', 'failed', 60_000)], added),
    noBuild: waitOf([], added),
  }).toEqual({
    building: 'building',
    switchBuild: 'waiting',
    removalDuringBuild: 'waiting',
    failed: 'failed',
    noBuild: 'waiting',
  })
  expect(repositoryChangesOf(imageBuilds([running]))).toBeNull()
})
