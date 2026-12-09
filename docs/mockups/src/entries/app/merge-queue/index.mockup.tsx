import { defineScreen } from '@mokly/mokly'
import {
  WorkspaceListScreen,
  workspaceListSchema,
} from '../../../screens/WorkspaceListScreen'

export const mergeQueue = defineScreen({
  title: 'Merge queue',
  description:
    'The Merge queue group stands at the top of the list of Acme, above the sections, because a queue holds entries. Each row is a normal workspace row, as in a section: its list mark, its name, and its time. The rows carry no labels, because the list mark shows the GitHub state and running work, and the bar names the place, the step, and the reason. Place 1, the next to merge, shows first, and a thin line joins the list marks of the layers of the GitHub stack. Upgrade to Next.js 16 is green, ready to merge. Fix flaky cart test, place 2, failed its checks. It keeps its place on the line, with its red mark and no label. Its bar shows Fix checks and says what the queue waits for. Upgrade to Next.js 16, before it, can still merge, and the two layers after it wait for it. Apple Pay button is grey, and a light runs around its mark while its checks run. Checkout address autocomplete is green, and a light runs around its mark while its agent rebases it onto #479, the pull request before it. Acme has one queue, so the group names no repository. A queued workspace shows only in the group, so Checkout keeps only Retry failed webhooks, and Infra counts one workspace. On a phone the group stands at the top of the list page, with the line through the marks of its taller rows. The child pages show the steps of a merge, two queues, a member stack, the drags, a row that cannot join, sub-workspaces, and the menus.',
  relatedDocs: [],
  propSchema: workspaceListSchema,
  props: {
    list: 'workspaces',
    menu: 'none',
    palette: 'closed',
    mergeQueue: 'one',
  },
  render: (props, context) => (
    <WorkspaceListScreen state={props} viewport={context.viewport} />
  ),
})
