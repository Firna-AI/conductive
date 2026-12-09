import { defineScreen } from '@mokly/mokly'
import {
  WorkspaceListScreen,
  workspaceListSchema,
} from '../../../screens/WorkspaceListScreen'

export const appShell = defineScreen({
  title: 'App shell',
  description:
    'The workspace list of an org, in the sections that the user made. A section is not a repository, so one section can hold workspaces of several repositories. On mobile it is the home screen, under an org switcher. On desktop it is the sidebar beside the org rail, and the main area waits for a choice. The mark of each workspace shows the checks or the merge of its pull request in one colour. The grey mark of Fix flaky cart test moves, because its agent works.',
  relatedDocs: [],
  propSchema: workspaceListSchema,
  props: { list: 'workspaces', menu: 'none', palette: 'closed' },
  useCasePaths: [
    'user-flows/create-workspace',
    'user-flows/reopen-stopped-workspace',
    'user-flows/open-workspace-from-palette',
    'user-flows/archive-from-list',
    'user-flows/create-org',
  ],
  render: (props, context) => (
    <WorkspaceListScreen state={props} viewport={context.viewport} />
  ),
})
