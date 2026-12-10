import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'

import { isRecord } from '../../worker/http'
import { readBoundedJson } from '../../worker/http/bounded-body'
import { CheckError } from '../live-input'
import { command, type LiveSandbox } from './live-command'
import type { Facts } from './live-report'

const API = 'https://api.instabox.sh'

/**
 * Replaces the `conductive` program of the installed release with a local
 * build, so the preview relay runs the code under test. The upload route is
 * not a route of the Worker adapter, so the live check calls it directly.
 */
export async function installLocalRelay(
  provider: LiveSandbox,
  key: string,
  machine: string,
  binary: string,
  facts: Facts,
): Promise<void> {
  const bytes = await readFile(binary)
  const digest = createHash('sha256').update(bytes).digest('hex')
  const target = '/home/user/cnd-live-conductive'
  const url = new URL(`/v1/machines/${machine}/files`, API)
  url.search = new URLSearchParams({ path: target, mode: '0755' }).toString()
  const response = await fetch(url, {
    method: 'PUT',
    headers: { 'X-API-Key': key, 'Content-Type': 'application/octet-stream' },
    body: bytes,
    redirect: 'manual',
    signal: AbortSignal.timeout(300_000),
  })
  const reply = response.ok
    ? await readBoundedJson(response.body, 65_536)
    : null
  if (!isRecord(reply) || reply.sha256 !== digest)
    throw new CheckError('The local relay upload did not arrive intact.')
  await command(
    provider,
    machine,
    [
      'set -e',
      `sudo -n install -m 755 -o root -g root ${target} /opt/conductive/current/conductive`,
      `rm -f ${target}`,
      'sudo -n systemctl stop conductive-preview-relay.service conductive-preview-relay.socket',
      'sudo -n systemctl start conductive-preview-relay.socket',
    ].join('\n'),
    'The local relay install',
  )
  facts.localRelaySha256 = digest.slice(0, 16)
}
