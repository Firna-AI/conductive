# The GitHub App

This page belongs to [GitHub banner](github-banner.md). It holds the
requirements and the decisions in force for the GitHub App: the install,
the return from GitHub, and the webhooks. The terms are those of the
[architecture doc](../architecture.md#terms).

## The App and its install

- One GitHub App gives the app its sign-in, its repository access, and its
  GitHub webhooks.
- A user installs the GitHub App on each GitHub account that owns
  repositories that the user wants to use.
- After an install, or a change of an install, GitHub returns the user to
  `https://app.conductive.build/github/setup`.
- From a browser, the return opens the screen where the user started the
  install or the change: Get started, Account, or the screen of a list with
  Manage access, such as Create org or the Repositories tab of org
  settings. A return without a known screen opens Home.
- A browser starts each install or change at the app, which keeps the
  screen in a cookie for up to 1 hour and then sends the browser to GitHub.
  The cookie is HttpOnly, Secure, and SameSite=Lax. The return deletes it.
- The return opens only a screen of the app origin. It never opens an API
  route or another site.
- A screen in `state` alone was rejected. Reason: GitHub drops `state` when
  the user changes an install that exists.
- The return needs no sign-in, and it trusts no value that GitHub adds.
  The app reads the installs with the user's own GitHub token.
- Get started and Account read the installs again each time that the user
  comes back to the page.
- A return through the sign-in callback was rejected. Reason: the callback
  refuses a GitHub reply that the app's own sign-in did not start.
- [The Mac app](desktop-sign-in.md#github-app-install) has its own return.

## Webhooks

- The GitHub App sends pull request, check, status, push, and repository
  webhooks to the Worker, at `https://api.conductive.build/v1/github/webhooks`.
  [Repository changes on GitHub](repository-changes-on-github.md) says what
  a repository webhook changes.
- A pull request webhook can also start the runs of automations, as
  [Pull request runs](pull-request-runs.md) says.
- The Worker accepts a GitHub webhook only with a valid GitHub signature.
