import { defineScreen } from '@mokly/mokly'
import { AccountScreen } from '../../../../screens/AccountScreen'
import { accountAgents, accountSchema } from '../../../../screens/accountState'

export const accountAntigravity = defineScreen({
  title: 'Antigravity',
  description:
    'The Agents tab of Cal with the switch "Let other members use your Google sign-in" of the Antigravity section on. The section says that Antigravity runs the Gemini models on the Google AI Pro or Ultra plan of Cal, and that he signs in to Google once, for all his workspaces. Its one row, Google account, says Signed in with cal.moore@gmail.com, and Sign out. The hint of the switch says that other members\' messages in the sessions of Cal use his Google sign-in. The warning under it stays: "Google\'s terms forbid sharing a Google AI plan with other people." The switch "Let turns that no person typed use your Google sign-in" follows, off. A muted note ends the section: a copy of the sign-in can outlive a lost access to an org, and a removal of the access of Antigravity in the Google account ends every copy.',
  rationale:
    'Antigravity decision 7 B, which Cal chose on 8 December 2026: the member signs in to Google once, and the Worker keeps an encrypted copy of the sign-in files for every Antigravity turn of the member in every workspace. So the section shows one sign-in, with the Google account that Antigravity reported, and no list of workspaces. Sign out removes the copy that the Worker keeps, and the next Antigravity turn then asks for a sign-in again. Antigravity decision 2 A of 7 December 2026: the share setting follows the rule of a Claude subscription. It starts off, the owner can turn it on, and the app warns that the terms of Google forbid sharing, because they forbid an entitlement shared across users. The warning shows in both values, so the owner reads it before a change. Antigravity has no API key, no own endpoint, and no org login, because Google allows its plans only in its own program and forbids pooling. Antigravity decision 4 E of 8 December 2026: the note says that a copy can outlive a lost access, and how to end every copy. A design call of the mockups on 8 December 2026: the row and the switch follow the row of a login of Claude or Codex, with the switch under the row in the same box, because the section now holds one sign-in.',
  relatedDocs: ['docs/mockups/logins.md'],
  propSchema: accountSchema,
  props: { ...accountAgents, antigravity: 'shared' },
  render: (props, context) => (
    <AccountScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'none',
      title: 'No Google sign-in',
      description:
        'Cal has no Google sign-in, such as after Sign out. The row Google account offers Sign in to Google, which starts a sign-in computer, as app/account/google-sign-in shows. No switch shows, because the switch belongs to a sign-in. The note stays, because a copy of an earlier sign-in can outlive Sign out too.',
      rationale:
        'Antigravity decision 8 C, which Cal chose on 8 December 2026: Account settings starts the one Google sign-in in a sign-in computer, a short-lived cloud computer that runs only the sign-in. A design call of the mockups on 8 December 2026: the switch shows only under a sign-in, as the switch of a Claude or Codex login shows only under that login, and a new sign-in starts with it off.',
      props: { antigravity: 'none' },
    },
    {
      slug: 'turns',
      title: 'Turns that no person typed',
      description:
        'The switch "Let turns that no person typed use your Google sign-in" is on, under the share setting, which is off. Its hint says that automations, agent calls, and watch wakes run Gemini models on the sign-in of Cal. So his automation with Gemini 4 Neon runs, as app/automations/automation/gemini/on shows. The hint of an automation and the cause of a failed run link to this tab while the switch is off.',
      rationale:
        "Antigravity decision 10 D, which Cal chose on 9 December 2026: automations and agent-created workspaces can run Gemini models, but only while the member turns this switch on. A turn that no person typed spends the Google AI plan of the member with nobody at the screen, so the member chooses it. The turns are automation runs, create_workspace and create_session calls, send_message calls to another session, and watch wakes. A design call of the mockups on 9 December 2026: the switch sits under the share setting, in the same box, because both decide who may spend the sign-in. It starts off, also after a new sign-in, as the share setting does. It shows only under a sign-in, as the share setting does, and Google's warning stays with the share setting, because the switch shares nothing with another person.",
      props: { antigravity: 'turns' },
    },
  ],
})
