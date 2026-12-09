import { defineScreen } from '@mokly/mokly'
import {
  NewWorkspaceScreen,
  newWorkspaceForm,
  newWorkspaceSchema,
} from '../../../../screens/NewWorkspaceScreen'

const join = ['user-flows/join']

export const firstBuild = defineScreen({
  title: 'First build',
  description:
    'New workspace of Firna, the new org of the invite-link flow, while the first build of its cloud computer runs. Cal has typed the task of the first workspace. A notice over the composer says that the cloud computer is being prepared, with the time of the build, and that Cal can send when it is ready. Cloud computer settings leads Cal, an admin, to the build with its log, where Cal can set up the scripts and the env vars during the wait. Send is off, and the message stays in the composer. A workspace starts from the image of the org, so Send waits for the first good build, in place of a create that fails. After the first good image, a later build leaves that image in use, so the page of Acme shows no notice.',
  relatedDocs: [],
  propSchema: newWorkspaceSchema,
  props: { ...newWorkspaceForm, org: 'new', firstBuild: 'running' },
  useCasePaths: join,
  render: (props, context) => (
    <NewWorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'ready',
      title: 'First build succeeded',
      description:
        'The first build of Firna succeeded. The notice is gone, and Send is on. The note under the repository names the build that the workspace starts from.',
      props: { firstBuild: 'succeeded' },
      useCasePaths: join,
    },
    {
      slug: 'failed',
      title: 'First build failed',
      description:
        'The first build of Firna failed. The notice says that the cloud computer did not build, and Cloud computer settings leads Cal, an admin, to the failed build with its log and Try again. Send stays off, and the message stays. The Settings link in the sidebar shows a dot. Only an admin builds the computer, so only an admin gets the link. A failed build gets no automatic retry.',
      props: { firstBuild: 'failed' },
    },
    {
      slug: 'no-build',
      title: 'No build',
      description:
        'Firna has repositories, but no build and no build that runs, such as after a first build that did not start. The notice asks for a build, and Cloud computer settings leads Cal to Build computer. Send stays off.',
      props: { firstBuild: 'none' },
    },
    {
      slug: 'member',
      title: 'Failed, seen by a member',
      description:
        'Priya, a member of Firna who is not an admin, opens New workspace after the first build failed. The notice says that an admin can try the build again, and it has no link, because only an admin builds the computer. Send stays off.',
      props: { firstBuild: 'failed', viewer: 'member' },
    },
  ],
})
