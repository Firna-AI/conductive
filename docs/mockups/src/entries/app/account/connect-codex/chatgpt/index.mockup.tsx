import { defineScreen } from '@mokly/mokly'
import { AccountScreen } from '../../../../../screens/AccountScreen'
import {
  accountAgents,
  accountSchema,
} from '../../../../../screens/accountState'

export const connectCodexChatGpt = defineScreen({
  title: 'Connect Codex with a ChatGPT plan',
  description:
    'The user chose ChatGPT plan in the switch of the Codex form. The form has no field. Its words say that Codex runs on the ChatGPT plan of the user after a sign-in. They say to turn on device code sign-in in the security settings of ChatGPT first, or to ask an admin of ChatGPT, who turns it on for a Business or Enterprise plan. Device code sign-in works with each ChatGPT plan, also Plus and Pro, once that setting is on. They quote no label, so they stay true when OpenAI renames the setting. The link Open ChatGPT settings follows them, and opens chatgpt.com/settings/security in a new tab. Get a code leads to app/account/connect-codex/chatgpt/code.',
  relatedDocs: [],
  propSchema: accountSchema,
  props: { ...accountAgents, form: 'codex-token' },
  render: (props, context) => (
    <AccountScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'code',
      title: 'Waiting for the ChatGPT sign-in',
      description:
        'The user pressed Get a code. The form gives the link to auth.openai.com/codex/device, where the user signs in to ChatGPT and enters the code. The address shows in full, so the user sees that the page is of OpenAI and can type it on another device. Then come the one-time code in large type, the warning never to share it and to enter only a code that this page shows, and that it expires in 15 minutes. The warning is there because device codes are a common target of phishing. A line with a spinner says that the page waits for the sign-in, and Cancel ends it. Once the user enters the code, the form closes, and the row shows Codex connected, as app/account/codex-token shows.',
      props: { codexSignIn: 'code' },
    },
    {
      slug: 'expired',
      title: 'ChatGPT code expired',
      description:
        'The user did not enter the code within 15 minutes. The form says that the code expired, without the old code, because an expired code cannot sign in. It offers Get a new code, which leads to app/account/connect-codex/chatgpt/code with a new code.',
      props: { codexSignIn: 'expired' },
    },
    {
      slug: 'refused',
      title: 'ChatGPT sign-in refused',
      description:
        'OpenAI refused the first request for a code, because device code sign-in is off for the ChatGPT account of the user. The form gives the cause in red with what to do: turn device code sign-in on in the security settings of ChatGPT, or ask an admin of ChatGPT. The link Open ChatGPT settings follows the cause, as it follows the words before the start. No code showed yet, so the button says Get a code, and leads to app/account/connect-codex/chatgpt/code. Once a code showed, the button says Get a new code. A sign-in that fails for another reason shows its own cause in the same place, without the link. One such cause says that the Codex login changed while the sign-in ran, and asks for a new code. That change ends the sign-in, so the sign-in never replaces the new login.',
      props: { codexSignIn: 'refused' },
    },
  ],
})
