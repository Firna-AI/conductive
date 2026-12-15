import { afterAll, beforeAll, describe } from 'vitest'

import { createHarness, type TestHarness } from '../../test-support/harness'
import { registerCommandContract } from '../contract-commands.test-support'
import { registerErrorContract } from '../contract-errors.test-support'
import { registerFileContract } from '../contract-files.test-support'
import {
  registerLifecycleContract,
  registerSnapshotContract,
} from '../contract-lifecycle.test-support'
import { registerPortContract } from '../contract-ports.test-support'
import { createInstaboxContractFixture } from './contract.test-support'

let harness: TestHarness
beforeAll(async () => {
  harness = await createHarness()
})
afterAll(async () => {
  await harness.dispose()
})

describe('Instabox SandboxProvider contract', () => {
  const createFixture = () => createInstaboxContractFixture(harness)
  registerLifecycleContract(createFixture)
  registerSnapshotContract(createFixture)
  registerCommandContract(createFixture)
  registerFileContract(createFixture)
  registerPortContract(createFixture)
  registerErrorContract(createFixture)
})
