import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../../screens/workspaceState'

export const composerDictateRefused = defineScreen({
  title: 'Recording refused',
  description:
    'The route refused the recording itself, for its size or for its type, with HTTP 413 or 415. The same recording would fail again, so the tab drops it, and the notice of a failed transcription shows without Try again and ×. The page stops each recording at the body limit of the route and records only a type that the route takes, so this happens only when the browser breaks those limits. The notice stays until the next press of Dictate or a send. The other notices of dictation are at app/composer/dictate/notices.',
  relatedDocs: ['docs/mockups/catalogue-dictation.md'],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, dictation: 'refused' },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
