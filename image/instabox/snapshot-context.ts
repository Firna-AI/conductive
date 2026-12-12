import { spawn } from 'node:child_process'
import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { SnapshotBuildError } from './snapshot-cli'

/** The public inputs of the image build on the build machine. */
const BUILD_INPUTS = [
  'image/instabox/Dockerfile',
  'image/instabox/remote-build.sh',
  'image/instabox/base-list.json',
  'image/linux',
]

/** The inputs of the strip and check steps, from `image/instabox/`. */
const STRIP_INPUTS = [
  'base-strip.py',
  'base-check.py',
  'base-list.json',
  'provider-notes.py',
  'conductive-instabox-notes.path',
  'conductive-instabox-notes.service',
]

export interface SnapshotContext {
  readonly directory: string
  readonly buildArchive: string
  readonly stripArchive: string
  readonly restoreArchive: string
  readonly imageFiles: string
}

function tar(arguments_: readonly string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(
      'tar',
      ['--owner=0', '--group=0', '--numeric-owner', ...arguments_],
      { stdio: 'ignore' },
    )
    child.once('error', () =>
      reject(new SnapshotBuildError('tar could not start.')),
    )
    child.once('close', (code) =>
      code === 0
        ? resolve()
        : reject(new SnapshotBuildError('tar could not pack the inputs.')),
    )
  })
}

/**
 * Packs only the named public inputs into a new private folder outside the
 * repository. The CLI copies only tracked files of a folder in a Git tree,
 * so each input goes up as one archive.
 */
export async function snapshotContext(root: string): Promise<SnapshotContext> {
  const directory = await mkdtemp(join(tmpdir(), 'cnd-instabox-snapshot-'))
  const buildArchive = join(directory, 'build.tar.gz')
  const stripArchive = join(directory, 'strip.tar')
  await tar(['-czf', buildArchive, '-C', root, ...BUILD_INPUTS])
  await tar([
    '-cf',
    stripArchive,
    '-C',
    join(root, 'image/instabox'),
    ...STRIP_INPUTS,
  ])
  return {
    directory,
    buildArchive,
    stripArchive,
    restoreArchive: join(directory, 'restore.tar'),
    imageFiles: join(directory, 'image-files.txt.gz'),
  }
}
