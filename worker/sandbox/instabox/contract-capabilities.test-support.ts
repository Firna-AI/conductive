import type { ContractReply } from '../contract-fixture.test-support'
import { supervisorPaths } from '../machine/command-paths'
import { FakeInstabox } from '../../test-support/fake-instabox'
import { fakeHelperEvents } from '../../test-support/fake-instabox-events'

/** Puts `sandbox-one` in the running state that every guest call needs. */
export function runningMachine(server: FakeInstabox, id = 'sandbox-one') {
  server.machines.set(id, {
    id,
    name: id,
    state: 'running',
    ready: true,
    metadata: {},
    persistentDiskGiB: 55,
    runStartedAt: server.now,
    maxRunMinutes: -1,
  })
}

/**
 * Sets the guest replies of one capability. It changes the fake before its
 * first await, because the file contract does not await `given`.
 */
export function capabilityReply(
  server: FakeInstabox,
  reply: ContractReply,
): boolean {
  runningMachine(server)
  const guest = server.guest
  switch (reply.kind) {
    case 'command':
      guest.result = reply.value
      return true
    case 'started_command':
      guest.nextJobId = reply.value.processId
      return true
    case 'command_status':
      guest.setJob(reply.value)
      return true
    case 'file': {
      const file = reply.value
      guest.files.set(
        file.path,
        file.encoding === 'base64'
          ? Uint8Array.from(atob(file.content), (value) => value.charCodeAt(0))
          : new TextEncoder().encode(file.content),
      )
      return true
    }
    case 'large_file':
      guest.sizes.set(reply.path, reply.sizeBytes)
      return true
    case 'file_info':
      guest.sizes.set(reply.path, reply.sizeBytes)
      guest.paths.set('/home/user/note.txt', reply.path)
      return true
    case 'wrong_file':
      guest.files.set(reply.path, new Uint8Array([1, 2]))
      guest.paths.set(reply.path, '/home/user/other.txt')
      return true
    case 'port':
      return true
    case 'invalid':
      if (reply.target === 'started_command') {
        guest.response = () =>
          fakeHelperEvents(
            `${JSON.stringify({ processId: server.apiKey, pid: 4321 })}\n`,
          )
        return true
      }
      if (reply.target === 'command_status') {
        guest.files.set(
          supervisorPaths.commandFile(1234, 'meta.json'),
          new TextEncoder().encode(
            '{"processId":5678,"pid":4321,"startTicks":"999"}',
          ),
        )
        return true
      }
      return false
    default:
      return false
  }
}
