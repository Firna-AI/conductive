import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const modelFavouritesChanged = defineScreen({
  title: 'A changed effort',
  description:
    'The member picked Opus 5.5 High, then chose Max in the submenu of Effort. The trigger reads "Opus 5.5 Max". No favourite is marked, because none is Opus 5.5 Max with Fast off. So the menu never claims that a changed choice is a favourite. The favourite Opus 5.5 Max Fast has fast mode on. The Effort row reads "Effort Max".',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, composer: 'picker', modelChoice: 'max' },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
