import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const skillMentionList = defineScreen({
  title: 'The list of skills',
  description:
    'Cal typed `/` with no query yet. The list shows every skill of the agent of the chosen model, in the order of their names, because a skill of the other agent does nothing in this message. A skill that both agents have shows once. The list scrolls, and it shows at most 100 rows. When no skill matches a query, the list closes, and Enter sends the text, because text such as `see /tmp` is common.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, composer: 'skill-start' },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'loading',
      title: 'Loading',
      description:
        'The workspace has no skills report yet. One line says Loading skills… in place of the rows, and the rows show as soon as the report arrives. The line shows for each query, because no list can say yet whether a skill matches. Enter still sends the text.',
      props: { composer: 'skill-loading' },
    },
    {
      slug: 'unavailable',
      title: 'No skills report',
      description:
        'The cloud computer started, and its runner sent no skills report, as an older runner does. One line says that the list of skills is unavailable. The words name what failed, so Cal knows that the repository can still have skills.',
      props: { composer: 'skill-unavailable' },
    },
    {
      slug: 'none',
      title: 'No skills',
      description:
        'The skills report is empty. For `/` alone, one line says that this repository has no skills. A query after `/` closes the list, as when nothing matches, because the list would only hide the chat.',
      props: { composer: 'skill-none' },
    },
  ],
})
