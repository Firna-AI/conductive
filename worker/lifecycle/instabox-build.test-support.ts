import { FakeInstabox } from '../test-support/fake-instabox'
import { SOFTWARE, type backendFixture } from './backend-test-support'
import { readBuildJob } from './build-data'
import { advanceImageBuild, startImageBuild } from './image-builds'

type Fixture = Awaited<ReturnType<typeof backendFixture>>

/** Routes the app's Instabox account to a fresh fake API. */
export function setupInstaboxAccount({
  env,
  dependencies,
}: Fixture['runtime']) {
  const server = new FakeInstabox()
  env.SANDBOX_PROVIDER_ACCOUNTS = JSON.stringify({
    instabox: {
      kind: 'instabox',
      apiKey: server.apiKey,
      baseSnapshotId: 'sn_base',
    },
  })
  const fetch = dependencies.fetch
  dependencies.fetch = (request) =>
    new URL(request.url).hostname === 'api.instabox.sh'
      ? server.fetch(request)
      : fetch(request)
  return server
}

/** Starts an org image build and advances it to the start of the snapshot step. */
export async function startInstaboxBuild(fixture: Fixture) {
  const { images, org, runtime, user } = fixture
  const db = images.env.DB
  const server = setupInstaboxAccount(runtime)
  server.guest.respond = (command) =>
    command.startsWith('df ')
      ? { ...server.guest.result, stdout: '57940492288 18874368 57921617920\n' }
      : undefined
  await db
    .prepare('UPDATE orgs SET provider_account = ? WHERE id = ?')
    .bind('instabox', org.id)
    .run()
  const id = await startImageBuild(images, {
    orgId: org.id,
    userId: user.id,
    kind: 'build',
    software: SOFTWARE,
  })
  for (let step = 0; step < 20; step++) {
    await advanceImageBuild(images, org.id, id)
    if ((await readBuildJob(db, org.id, id)).phase === 'snapshot')
      return { id, server }
  }
  throw new Error('The Instabox build did not reach the snapshot step.')
}
