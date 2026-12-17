import { defineScreen } from '@mokly/mokly'
import {
  NewWorkspaceScreen,
  newWorkspaceForm,
  newWorkspaceSchema,
} from '../../../../screens/NewWorkspaceScreen'

export const waitingRepository = defineScreen({
  title: 'Waiting repository',
  description:
    'Cal, an admin of Acme, added acme/admin-dashboard on the Repositories tab and selected Done, which started a build. The open repository menu lists each chosen repository. acme/admin-dashboard keeps its place, off, with the note "Ready after the build". The form holds acme/storefront, the first ready repository, so Send stays on. A create in a waiting repository would fail, so the form picks the first ready one. The note says when the repository is ready: after the build that runs, after a build succeeds when the newest build failed, or after the next build. The phone opens the menu as a sheet.',
  relatedDocs: [],
  propSchema: newWorkspaceSchema,
  props: {
    ...newWorkspaceForm,
    repositories: 'waiting',
    repositoryMenu: 'open',
  },
  render: (props, context) => (
    <NewWorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'kept-draft',
      title: 'Kept draft in a waiting repository',
      description:
        'A kept draft of Cal holds acme/admin-dashboard, which waits for the build that runs. The form keeps the choice of the person, so it does not move the draft to another repository. The picker shows it, and the note of the cloud computer gives way. A notice over the composer says that acme/admin-dashboard is ready after the build, with a spinner, and that Cal can send then or choose another repository. Cloud computer settings leads Cal, an admin, to the build that runs. Send is off, and the message stays.',
      props: { repositories: 'draft-waits', repositoryMenu: 'closed' },
    },
    {
      slug: 'none-ready',
      title: 'No repository ready',
      description:
        'Acme chose only acme/admin-dashboard, after an admin replaced the repositories of its cloud computer, and the build of the add failed. The picker shows acme/admin-dashboard. The notice over the composer says that it is ready after a build succeeds, and that the last build failed. Cloud computer settings leads Cal to the failed build with Try again, because a failed build gets no automatic retry. Send is off, and the Settings link in the sidebar shows a dot.',
      props: {
        repositories: 'none-ready',
        repositoryMenu: 'closed',
        waitingBuild: 'failed',
      },
    },
    {
      slug: 'member',
      title: 'No repository ready, seen by a member',
      description:
        'Priya, a member of Acme who is not an admin, opens New workspace while no chosen repository is ready and the last build failed. The notice says that an admin can try the build again, and it has no link, because only an admin builds the computer. Send is off.',
      props: {
        repositories: 'none-ready',
        repositoryMenu: 'closed',
        waitingBuild: 'failed',
        viewer: 'member',
      },
    },
  ],
})
