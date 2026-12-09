import { shellQuote } from './commands'

/**
 * The transient system unit that holds the startup script and each program
 * that it starts. Its processes keep the unit active, so a memory resume
 * can see whether they still run.
 */
export const STARTUP_SCOPE = 'conductive-startup.scope'

/**
 * The digest of the script that the unit last ran, so that a memory resume
 * runs a changed script again.
 */
export const STARTUP_DIGEST_FILE = '/run/conductive/startup.digest'

/**
 * Runs the saved startup script in its own unit, as the sandbox user with
 * the groups and the login environment of that user, and with the env file
 * and the folder of the repository. It first stops the programs that are
 * left from an earlier run, so that no program starts twice. The script's
 * output and exit code reach the start log as before.
 */
export function startupUnitCommand(path: string, digest: string): string {
  const run = [
    'set -a',
    '. /run/ascii-secrets/env.sh',
    'set +a',
    'cd "$CONDUCTIVE_REPOSITORY_DIR"',
    `exec /bin/bash ${shellQuote(path)}`,
  ].join('\n')
  return [
    `sudo -n -- systemctl stop -- ${STARTUP_SCOPE} 2>/dev/null || :`,
    `printf '%s\\n' ${shellQuote(digest)} > ${shellQuote(STARTUP_DIGEST_FILE)}`,
    `sudo -n -- systemd-run --scope --quiet --collect --unit=${STARTUP_SCOPE} -- runuser -u user -- /bin/bash -lc ${shellQuote(run)}`,
  ].join('\n')
}
