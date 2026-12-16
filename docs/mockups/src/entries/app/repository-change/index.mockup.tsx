import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../screens/WorkspaceScreen'
import {
  checksWorkspace,
  workspaceStateSchema,
} from '../../../screens/workspaceState'

export const repositoryChange = defineScreen({
  title: 'Change the repository',
  description:
    'Cal opens the repository in the header of Checkout address autocomplete, which works in acme/storefront. The menu lists only the repositories that Acme chose, with a check on acme/storefront. On a phone the repository sits in the line under the name, and the menu is a sheet. Every member can change the repository, as for Continue.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: {
    ...checksWorkspace,
    banner: 'checks-running',
    overlay: 'repository',
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'question',
      title: 'The question before the change',
      description:
        'Cal picked acme/billing-service. The workspace has work that it stops following, so a question comes first. The first list gives the files and the commit that are not pushed in acme/storefront, the open pull request #482, and the pushed commits of the branch. All of it stays. The second list gives a changed file in acme/billing-service, which moves to the new branch. Cancel keeps the workspace as it is. On a phone the question is a sheet.',
      props: { localWork: 'changes', overlay: 'repository-change' },
    },
    {
      slug: 'changing',
      title: 'The change runs',
      description:
        "The change runs: it starts a stopped cloud computer first, fetches the latest main of acme/billing-service with Cal's GitHub access, creates the new branch, and copies the context folder. The copy keeps the notes and the attached files with the workspace. The button shows a spinner and the new repository.",
      props: { repositoryMove: 'changing', overlay: 'none' },
    },
    {
      slug: 'failed',
      title: 'The change stopped',
      description:
        'Git could not move the changed file of acme/billing-service to the new branch, because it clashes with the latest main. The change stopped, and the workspace stays in acme/storefront on its old branch. A toast names the reason.',
      props: { overlay: 'repository-failed' },
    },
    {
      slug: 'changed',
      title: 'After the change',
      description:
        'The workspace works in acme/billing-service, on the new branch calummoore/checkout-address-autocomplete-v2-9c1e. The pull request bar starts again at the state without a pull request, and Changes is empty. The session keeps its chat, and a note at the place of the change names who changed it, the new repository, and the new branch. Each session shows the note, so every member sees why the repository changed.',
      props: {
        focus: 'chat',
        files: 'changes',
        banner: 'no-commits',
        overlay: 'none',
        repositoryMove: 'changed',
        conversation: 'repository-changed',
      },
    },
  ],
})
