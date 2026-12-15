import { ProviderError } from '../errors'
import type { CommandFileName, MachineCommandPaths } from './command-status'

/** The private runtime folder that the shared command supervisor writes. */
const SUPERVISOR_FOLDER = '/run/conductive-e2b-commands'

/** The guest paths of the files of one supervised command and its process. */
export const supervisorPaths: MachineCommandPaths = {
  commandFile(processId: number, name: CommandFileName): string {
    if (!Number.isSafeInteger(processId) || processId < 1)
      throw new ProviderError('invalid_request', 400)
    return `${SUPERVISOR_FOLDER}/${processId}/${name}`
  },
  processStat(pid: number): string {
    if (!Number.isSafeInteger(pid) || pid < 1)
      throw new ProviderError('invalid_request', 400)
    return `/proc/${pid}/stat`
  },
}
