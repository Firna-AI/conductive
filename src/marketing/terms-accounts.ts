import { productName } from '../shared/brand'
import { list, text, type LegalDocument } from './legal-text'

/**
 * The section of the terms on your accounts: GitHub, the cloud computer
 * accounts, the agent logins and who pays for them, and the Google sign-in
 * of Antigravity with its reach. The facts come from the architecture and
 * the protocol docs.
 */
export const termsAccountsSection: LegalDocument['sections'][number] = {
  title: 'Your accounts',
  blocks: [
    list(
      text`You sign in with GitHub, through the GitHub App of
        ${productName}. The app can reach each repository where you
        install its GitHub App and have access. It reads your repository
        rights and merge method from GitHub. It shows Merge only when
        your GitHub rights let you merge. It shows Ready for review on a
        draft pull request only when you have write access or more.`,
      text`When an admin saves a skills repository, and when a member
        opens Skills, ${productName} reads its repository details and
        file tree on GitHub. The lookup uses that member's GitHub
        sign-in. The cloud computer copies and updates the public
        repository without a GitHub token.`,
      text`${productName} runs each workspace's cloud computer in one of
        its own accounts with a cloud computer provider. The operator
        can switch an org to another account by building its cloud
        computer setup again there. New workspaces use the new account
        when that build succeeds, and the old account until then.
        Existing workspaces keep their accounts. You need no account or
        key of your own for them.`,
      text`Each session keeps one agent login: its starter's personal
        login or the org login. Your usable personal login comes first
        for a new session. If you have none, the session uses the org
        login when available. An admin can turn on Use for every member
        to give the org login priority for new sessions. If the org
        login cannot be used, your usable personal login serves instead.
        Older sessions keep their login.`,
      text`A member whom the org login serves needs no personal login.
        Each automation run follows the same login rule as a new session
        of its owner.`,
      text`For a Claude subscription, a ChatGPT plan, or a Google AI
        plan, model use bills to its connected account under the terms
        of Anthropic, OpenAI, or Google.
        For a provider API key, the account of that key pays.
        For an own endpoint login, the account of the endpoint pays
        under its terms. You are responsible for the endpoint that you
        connect and for following its terms.`,
      text`${productName} keeps agent logins outside cloud computers,
        except the Google sign-in of Antigravity.
        Each turn of Claude or Codex gets a temporary credential for
        model requests.
        These agents send their model requests and receive their answers
        through ${productName} on Cloudflare. These requests
        can hold your messages, files, code, and command results.
        ${productName} adds the login and sends each request to
        Anthropic, OpenAI, or the chosen endpoint. An own endpoint gets
        the messages, files, and command results of each turn on its
        login, whoever sent the message. Its address and key never reach
        a cloud computer. ${productName} starts turns only with
        supported agent software. Agent settings in the repository can
        send the model requests of the agents to another
        address instead.`,
      text`Antigravity runs Google's own program in the cloud computer,
        on your Google sign-in. You sign in once on Google's page. The
        sign-in can start a short-lived cloud computer that runs only
        that sign-in. ${productName} keeps an encrypted copy of your
        sign-in, and gives it to a cloud computer only during the
        sign-in and while an Antigravity turn on it runs. Antigravity
        sends its model requests from the cloud computer straight to
        Google, not through ${productName}. Google's terms limit how
        other software may use an Antigravity sign-in. Google can see
        the copy that ${productName} keeps as such a use, and can then
        suspend your Antigravity access. You decide whether to use your
        sign-in in this way.`,
      text`The Google sign-in gives access to Google Cloud too, not only
        to Antigravity. So each copy of your sign-in can reach each
        Google Cloud project that your Google account can reach. This
        holds for a copy in a cloud computer and for the copy that
        ${productName} keeps. A person or a program with a copy can first
        add lasting access to such a project, such as a service account
        key. A removal of Antigravity's access in your Google account
        does not end that lasting access. Sign in only with a Google
        account that can reach no Google Cloud project of value.`,
      text`Keep your keys and logins safe. Connect only accounts that you
        have permission to use. If a key or login is exposed, revoke it
        with its provider and remove or replace it in ${productName}.`,
    ),
  ],
}
