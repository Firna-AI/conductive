/**
 * The words of the note of a new target branch. Each session of a
 * workspace shows the note when the target branch of the workspace
 * changes. A call of an agent names the member who sent the message and
 * the session of the agent. A new base of the open pull request on GitHub
 * names the pull request. Both name the new target branch. The note
 * reaches no agent. The module draws nothing and reads no fixtures.
 */

/**
 * The words of the note of a call: before the new target branch, and
 * between it and the chip of the session of the agent. `who` is "You" for
 * the member who sent the message. "in" comes before the chip, as in the
 * line of a wake, because "from" could read as the earlier target.
 */
export function targetCallNote(who: string): {
  before: string
  between: string
} {
  return { before: `${who} changed the target branch to `, between: ' in ' }
}

/**
 * The words of the note of a new base on GitHub: before the new target
 * branch, between it and the pull request, the words of the link to the
 * pull request, and the tooltip of that link.
 */
export const targetGitHubNote = {
  before: 'The target branch changed to ',
  between: ' on ',
  pullRequest: (number: number) => `pull request #${number}`,
  open: (number: number) => `Open pull request #${number} on GitHub`,
} as const
