import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const composerPicker = defineScreen({
  title: 'Model and effort',
  description:
    'The open picker: the five favourites of Cal first, each as its model with its effort and Fast in the muted colour. It marks Opus 5.5 High, the current choice. This session runs Claude, so GPT-6.1 Sol High ends with the external link icon, because it opens a new session with the draft. A Claude session and a Codex session keep separate memory, so the switch cannot stay in one session. A screen reader says New session for the icon. All models opens the Claude models and the Codex models in two groups, with no brand names, as app/model-favourites/all-models shows. The effort levels of the chosen model follow, with High marked. Opus 5.5 offers fast mode, so the Fast switch ends the menu, off, after ⇧⌘E, the key of Fast mode, as app/fast-mode shows.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, composer: 'picker' },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
