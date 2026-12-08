import { machineSegment, operationSegment, snapshotSegment } from './identity'

/**
 * The fixed Instabox routes of the Worker. The list has no route for the
 * port agent, the desktop, a fork, or a key, so no caller can reach them.
 */
export type InstaboxRoute =
  | { operation: 'createMachine' }
  | {
      operation:
        | 'getMachine'
        | 'updateMachine'
        | 'deleteMachine'
        | 'startMachine'
        | 'stopMachine'
        | 'suspendMachine'
        | 'exec'
        | 'fileContent'
        | 'publishPort'
        | 'saveSnapshot'
      machineId: string
    }
  | { operation: 'getOperation'; operationId: string }
  | { operation: 'getSnapshot' | 'deleteSnapshot'; snapshotId: string }

export function instaboxRoute(route: InstaboxRoute): {
  method: string
  path: string
} {
  switch (route.operation) {
    case 'createMachine':
      return { method: 'POST', path: '/v1/machines' }
    case 'getOperation':
      return {
        method: 'GET',
        path: `/v1/operations/${operationSegment(route.operationId)}`,
      }
    case 'getSnapshot':
    case 'deleteSnapshot':
      return {
        method: route.operation === 'getSnapshot' ? 'GET' : 'DELETE',
        path: `/v1/snapshots/${snapshotSegment(route.snapshotId)}`,
      }
    default:
      return machineRoute(route.operation, machineSegment(route.machineId))
  }
}

function machineRoute(
  operation: Extract<InstaboxRoute, { machineId: string }>['operation'],
  machine: string,
): { method: string; path: string } {
  const base = `/v1/machines/${machine}`
  switch (operation) {
    case 'getMachine':
      return { method: 'GET', path: base }
    case 'updateMachine':
      return { method: 'PATCH', path: base }
    case 'deleteMachine':
      return { method: 'DELETE', path: base }
    case 'startMachine':
      return { method: 'POST', path: `${base}/start` }
    case 'stopMachine':
      return { method: 'POST', path: `${base}/stop` }
    case 'suspendMachine':
      return { method: 'POST', path: `${base}/suspend` }
    case 'exec':
      return { method: 'POST', path: `${base}/exec` }
    case 'fileContent':
      return { method: 'GET', path: `${base}/files/content` }
    case 'publishPort':
      return { method: 'POST', path: `${base}/ports` }
    case 'saveSnapshot':
      return { method: 'POST', path: `${base}/snapshots` }
  }
}
