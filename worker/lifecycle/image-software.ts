import type { CommitAuthor } from '../../src/shared/generated/CommitAuthor'
import { HttpError, isRecord } from '../http'
import { privilegedCommand } from '../terminal/privileged'
import { TERMINAL_FOLDER_FILE } from '../terminal/bridge/folder'
import { shellQuote } from './commands'
import { packagesStep, type ImagePackages } from './image-packages'
import {
  releaseInstallScript,
  startupBootstrap,
  type StartupBootstrap,
} from './software-bootstrap'
import type { SoftwareRelease } from './software-release'
import {
  savedScriptCommand,
  stageSavedScript,
  type SavedScript,
} from './saved-script'
import { startupUnitCommand } from './startup-unit'

export interface ImageSoftwareArtifact {
  url: string
  sha256: string
}

export function readImageSoftware(value: unknown): ImageSoftwareArtifact {
  if (
    !isRecord(value) ||
    typeof value.url !== 'string' ||
    typeof value.sha256 !== 'string' ||
    !/^[a-fA-F0-9]{64}$/.test(value.sha256)
  ) {
    throw new HttpError(
      503,
      'runner_software_unavailable',
      'The cloud computer software is not available. Try again later.',
    )
  }
  let url: URL
  try {
    url = new URL(value.url)
  } catch {
    throw new HttpError(
      503,
      'runner_software_unavailable',
      'The cloud computer software is not available. Try again later.',
    )
  }
  if (
    url.protocol !== 'https:' ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  ) {
    throw new HttpError(
      503,
      'runner_software_unavailable',
      'The cloud computer software is not available. Try again later.',
    )
  }
  return { url: url.href, sha256: value.sha256.toLowerCase() }
}

/**
 * The software step of an image build, as one command. `when-missing` runs
 * the apt part only when the image lacks a package or a masked ttyd
 * service. The Worker chooses it only when the image holds the current apt
 * part, as `build-software.ts` says.
 */
export function installImageSoftware(
  release: SoftwareRelease,
  packages: ImagePackages = 'install',
): string {
  return [
    'set -eu',
    packagesStep(packages),
    privilegedCommand(releaseInstallScript(release)),
  ].join('\n')
}

/**
 * Git uses the owner's author outside an agent turn. The `author` and
 * `committer` keys win over a `user` setting that a script writes into a
 * repository. The runner's turn variables win over both.
 */
function ownerGitSettingsCommand(owner: CommitAuthor): string {
  return [
    '(',
    '  umask 022',
    ...['author', 'committer'].flatMap((role) => [
      `  sudo -n git config --system ${role}.name ${shellQuote(owner.name)}`,
      `  sudo -n git config --system ${role}.email ${shellQuote(owner.email)}`,
    ]),
    ')',
  ].join('\n')
}

/** Restarts the runner under the lock of each start. */
export const RUNNER_RESTART_COMMAND =
  'sudo -n flock /run/conductive/bootstrap-activate.lock systemctl restart conductive-runner.service'

/** How one start treats the startup script and the runner. */
export interface StartupRun {
  /** The script runs in a unit of its own, on a provider that keeps memory. */
  readonly unit: boolean
  /** `keep`: the programs of its last run still run, so it does not run. */
  readonly script: 'keep' | 'run'
  /** The runner kept running through a memory stop and needs no restart. */
  readonly runnerKept: boolean
  /** The digest of the saved script, which the unit records. */
  readonly digest: string
}

/** A start after a cold boot on a provider that keeps no memory. */
export const COLD_STARTUP_RUN: StartupRun = {
  unit: false,
  script: 'run',
  runnerKept: false,
  digest: '',
}

function startupScriptCommand(
  path: string,
  script: SavedScript,
  run: StartupRun,
): string[] {
  if (run.script === 'keep') return []
  if (run.unit)
    return [
      stageSavedScript(path, script),
      startupUnitCommand(path, run.digest),
    ]
  return [
    savedScriptCommand(path, script, [
      'set -a',
      '. /run/ascii-secrets/env.sh',
      'set +a',
      'cd "$CONDUCTIVE_REPOSITORY_DIR"',
    ]),
  ]
}

export function workspaceStartupCommand(
  script: SavedScript,
  owner: CommitAuthor | null,
  mode: 'workspace' | 'retention' = 'workspace',
  bootstrap?: StartupBootstrap,
  run: StartupRun = COLD_STARTUP_RUN,
): string {
  const path =
    mode === 'retention'
      ? '/run/conductive/retention-startup.sh'
      : '/run/conductive/startup.sh'
  return [
    'set -eu',
    'umask 077',
    ...(owner ? [ownerGitSettingsCommand(owner)] : []),
    'sudo -n install -d -m 700 -o user -g user /run/conductive',
    // A start gives the terminal the folder of its variables again.
    `rm -f -- ${shellQuote(TERMINAL_FOLDER_FILE)}`,
    ...startupScriptCommand(path, script, run),
    ...(mode === 'workspace'
      ? [
          ...(bootstrap ? [startupBootstrap(bootstrap)] : []),
          'touch /run/conductive/workspace-ready',
          ...(run.runnerKept ? [] : [RUNNER_RESTART_COMMAND]),
        ]
      : []),
  ].join('\n')
}
