import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../../screens/workspaceState'

export const reopenedWakeUp = defineScreen({
  title: 'A wake-up opens its closed session',
  description:
    'Cal asked the agent of a later session, Watch the checks of #482, to read the checks the next morning. The agent set a wake-up for 09:00, and Cal then closed the tab. At 09:00 the wake-up opened the session again. Its tab came back as the last tab of the row, and the wake-up line starts its turn: the agent reads the checks of #482. Cal pressed the tab, so the chat shows the turn that set the wake-up, then the line and the turn that runs. On a phone the row shows the three session tabs.',
  rationale:
    'Cal chose D of wake-up decision 7 on 1 December 2026: at its time, a wake-up of a closed session opens the session again and starts its turn, as an entry of the session history reopens it. So a member can close an idle tab and keep the work that waits. The tab comes back at the end of the row, as each tab that opens does. The reopen adds no line of its own, because the wake-up line already says why the session works again.',
  relatedDocs: [
    'docs/protocol/agents-and-sessions.md',
    'docs/protocol/tab-row.md',
    'docs/protocol/wake-ups-delivery.md',
  ],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    tab: 'reopened-session',
    conversation: 'wake-up-reopened',
    banner: 'none',
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'history',
      title: 'Before the wake-up',
      description:
        'In the evening, Cal closed the tab of Watch the checks of #482 after its agent set the wake-up. The next morning before 09:00, the session history lists that session first, closed 15h ago, with the arrow that reopens it. Its wake-up waits with it. On a phone the history is a sheet.',
      rationale:
        'The history shows no mark for a pending wake-up. The card of the wake-up shows when the session opens again, and the wake-up line says why it opened.',
      props: {
        tab: 'session',
        conversation: 'wake-up-reopen-history',
        overlay: 'history',
      },
    },
    {
      slug: 'other-tab',
      title: 'Beside the shown tab',
      description:
        'Cal reads Address autocomplete when the wake-up comes at 09:00. The tab of Watch the checks of #482 comes back at the end of the row, and its mark shows that its agent works. The workspace shows that it works too. The shown tab stays, so the reopen does not take the chat away from Cal. A press on the tab shows the session.',
      rationale:
        'No member opened the session, so the shown tab of each member stays. The reopen shows the tab again to every member, because the members share the sessions of a workspace.',
      props: { tab: 'session', conversation: 'wake-up-reopened-other-tab' },
    },
  ],
})
