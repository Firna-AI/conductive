import { expect, it } from 'vitest'

import {
  RUNNER_RESTART_COMMAND,
  workspaceStartupCommand,
} from './image-software'
import { readSavedScript } from './saved-script'
import { STARTUP_DIGEST_FILE, STARTUP_SCOPE } from './startup-unit'

const SCRIPT = readSavedScript('npm run dev &')

function unquote(command: string): string {
  return command.replaceAll("'\"'\"'", "'")
}

it('runs the startup script in its own unit, after it stops the programs of its last run', () => {
  const command = unquote(
    workspaceStartupCommand(SCRIPT, null, 'workspace', undefined, {
      unit: true,
      script: 'run',
      runnerKept: false,
      digest: 'digest-one',
    }),
  )
  const stop = command.indexOf(`systemctl stop -- ${STARTUP_SCOPE}`)
  const digest = command.indexOf(`'digest-one' > '${STARTUP_DIGEST_FILE}'`)
  const run = command.indexOf(
    `systemd-run --scope --quiet --collect --unit=${STARTUP_SCOPE} -- runuser -u user -- /bin/bash -lc`,
  )
  expect([stop, digest, run].every((index) => index > 0)).toBe(true)
  expect(stop).toBeLessThan(digest)
  expect(digest).toBeLessThan(run)
  expect(command).toContain("exec /bin/bash '/run/conductive/startup.sh'")
  expect(command).not.toContain("\nbash '/run/conductive/startup.sh'")
  expect(
    command.indexOf('touch /run/conductive/workspace-ready'),
  ).toBeGreaterThan(run)
  expect(command.endsWith(RUNNER_RESTART_COMMAND)).toBe(true)
})

it('keeps a running startup script and the runner as they are after a memory resume', () => {
  const command = workspaceStartupCommand(
    SCRIPT,
    null,
    'workspace',
    undefined,
    { unit: true, script: 'keep', runnerKept: true, digest: 'digest-one' },
  )
  expect(command).not.toContain('/run/conductive/startup.sh')
  expect(command).not.toContain(STARTUP_SCOPE)
  expect(command).not.toContain('conductive-runner.service')
  expect(command.endsWith('touch /run/conductive/workspace-ready')).toBe(true)
})
