import { defineScreen } from '@mokly/mokly'
import { OperatorScreen, operatorSchema } from '../../../screens/OperatorScreen'

export const operator = defineScreen({
  title: 'Operator',
  description:
    'The page of the operator, the person who runs the app for everyone. Four numbers lead: users, orgs, and workspaces, each with its new ones of the last 7 days, and the cloud computers that run now, for workspaces and for builds. A line under the users counts the people on the waitlist and opens the Waitlist tab. Then come the workspaces in each state, and Long runs: the 10 workspaces whose cloud computers have run the longest since their last start, longest first. Each row gives the org, the owner with the workspace number, the cloud computer ID with Copy, the last activity, and the run length with the state mark under it. The list shows no workspace name, so it keeps the least personal data. Copperline, a deleted org, and Hexwave, a suspended org whose 2 cloud computers still stop, show their mark under the name. The run of Lumen Works belongs to @pike-o, whom an operator suspended, so the Suspended mark shows under the login. The list keeps deleted and suspended orgs, and marks a suspended owner, because those runs need the operator most. A phone keeps the org, the run length, and the state mark. For a suspended owner, it adds the login and the mark under the org. Then come the new workspaces and the new users of each day for the last 30 days, and the five orgs with the most workspaces. The states are Running, Stopped, Failed, Archived, and Removed. Removed counts the archived workspaces whose 14 days ended, apart from Archived, and the five orgs count every workspace. Refresh reads the numbers again. The page shows counts, names, IDs, dates, and states only, never a chat, a file, or a secret of an org. The tabs Orgs and Users search every org and every user, the Waitlist tab lists the people who wait, and the Invite codes tab holds the codes and the pause of sign-ups. Operator in the rail opens the section, above the account, and only an operator sees it.',
  relatedDocs: [],
  propSchema: operatorSchema,
  props: { numbers: 'ready', signUps: 'open', waitlist: 'on' },
  render: (props, context) => (
    <OperatorScreen state={props} viewport={context.viewport} />
  ),
})
