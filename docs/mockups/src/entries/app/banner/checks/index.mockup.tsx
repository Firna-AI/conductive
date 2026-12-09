import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  checksWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

const mergeFlow = ['user-flows/merge-and-continue'] as const

export const checks = defineScreen({
  title: 'Checks and merge',
  description:
    'The pull request is open, and its checks still run. The bar offers no action of its own. Its number opens the pull request on GitHub.',
  relatedDocs: [],
  movedFrom: 'app/banner/checks-running',
  propSchema: workspaceStateSchema,
  props: { ...checksWorkspace, banner: 'checks-running' },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'failed',
      title: 'Checks failed',
      description:
        'Two checks failed. The bar gives the count, and Fix checks sends the agent a fixed prompt that names the failed checks. The Checks tab names them.',
      movedFrom: 'app/banner/checks-failed',
      props: { banner: 'checks-failed' },
    },
    {
      slug: 'ready-to-merge',
      title: 'Ready to merge',
      description:
        'Every check passed and a reviewer approved. Squash and merge merges as the viewer on one click, with the merge method that GitHub gives the viewer. The button shows only when GitHub gives the viewer the right to merge, read with the GitHub token of the viewer.',
      movedFrom: 'app/banner/ready-to-merge',
      props: { banner: 'ready-to-merge' },
      useCasePaths: mergeFlow,
    },
    {
      slug: 'merged',
      title: 'Merged',
      description:
        'The pull request is merged into the default branch. Continue moves the workspace to a new branch from the latest main and keeps the sessions. Archive shows beside it, for the owner of the workspace and the admins of the org. Every member can press Continue. Continue takes the purple tint of the bar, as the main action of each tinted bar does.',
      movedFrom: 'app/banner/merged',
      props: { banner: 'merged' },
      useCasePaths: mergeFlow,
    },
  ],
})
