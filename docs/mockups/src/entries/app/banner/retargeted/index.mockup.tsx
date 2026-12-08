import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  checksWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const retargeted = defineScreen({
  title: 'New target branch',
  description:
    'Cal stopped the first turn before the agent opened a pull request. Then he asked the agent of Address autocomplete to change the target branch to release/2026.11, because the fix goes out in that release. The agent ran the workspace tool, and its turn ended. The bar now names calummoore/checkout-autocomplete → release/2026.11, so Create PR opens the pull request into that branch. A note at the place of the call names who sent the message, the new target branch, and the session of the agent: "You changed the target branch to release/2026.11 in", then the session chip of Address autocomplete. The work of the turn folds, and the note stays in view between the fold and the answer. Each other session of the workspace shows the same note. On a phone the chip moves to the next line whole.',
  rationale:
    'Cal chose option B of retarget decision 5 on 3 December 2026: each session of the workspace shows a note for each new target, as after Continue, so members in every session learn of the new target and its source. The note of a call names the sender, because the call acts for the sender, and the session of the agent with the session chip of a wake line. The words come before the chip, because the title of a session often reads as a command. "in" comes before the chip, as in a wake line, because "from" could read as the earlier target. The note comes when the stored target changes, so in the session of the call it comes inside the turn, after the call. It is not part of the work of the turn, so it does not fold, as the note of a change of the capabilities does not. The chip of the session of the call shows in that session too, so each session shows the same words. The note reaches no agent, because agents learn the new target from the branch line. Options C and E, a message under the bar, were rejected, because each needs a rule for when it hides.',
  relatedDocs: [
    'docs/protocol/base-branches.md',
    'docs/protocol/chat-and-events.md',
  ],
  propSchema: workspaceStateSchema,
  props: {
    ...checksWorkspace,
    focus: 'chat',
    banner: 'none',
    base: 'retargeted',
    conversation: 'retargeted',
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'by-member',
      title: 'A call of another member',
      description:
        'Priya asked the agent of the second session, Debounce the address lookups to 250 ms, for the new target branch. Cal reads Address autocomplete, which had no turn then, so the note comes at the end of its chat: "Priya Raman changed the target branch to release/2026.11 in", then the session chip of Debounce the address lookups to 250 ms. A press on the chip opens that session.',
      rationale:
        'The chip tells each member where the message was sent, so a member can read why the target changed. The note names the member who sent the message, as the note of Continue names the member who pressed it.',
      props: { conversation: 'retargeted-by-member' },
    },
    {
      slug: 'pull-request',
      title: 'A call with an open pull request',
      description:
        'Pull request #482 is open. Cal asked the agent of Address autocomplete for the new target branch. The Worker changed the base of #482 on GitHub with the GitHub token of Cal, then stored the new target. The chat shows one note, the note of the call, and the answer of the agent says that #482 targets release/2026.11 too. The bar shows #482 and its state, which name no target branch, so the note is the one place in the chat and the bar that names the new target.',
      rationale:
        'Retarget decision 2 C writes the new base on GitHub first, then stores the target. The note comes when the stored target changes, so the next read of GitHub finds the same base and gives no second note.',
      props: {
        banner: 'ready-to-merge',
        conversation: 'retargeted-pull-request',
      },
    },
    {
      slug: 'on-github',
      title: 'A new base on GitHub',
      description:
        'Priya changed the base of #482 to release/2026.11 on GitHub. The target branch follows the base of the open pull request, so the next read of GitHub stores the new target. Each session shows a note at its end: "The target branch changed to release/2026.11 on pull request #482", with the arrow of a link to GitHub. The note names the pull request, not a member. A press on the link opens #482 on GitHub. A gh pr edit --base of an agent, and the new base that GitHub gives a stacked pull request, show the same note.',
      rationale:
        'Option D of retarget decision 5, a note for a call only, was rejected, because a new base that GitHub gives a stack and a gh pr edit --base of an agent then show nothing. A read of GitHub gives the new base, not the member who changed it, so the note names the pull request. The link has the arrow of the number of the pull request in the bar.',
      props: { banner: 'ready-to-merge', conversation: 'retargeted-on-github' },
    },
  ],
})
