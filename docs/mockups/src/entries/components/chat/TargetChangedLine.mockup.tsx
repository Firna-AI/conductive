import { defineComponent } from '@mokly/mokly'
import { TargetChangedLine } from '../../../../../../src/ui/components/chat/TargetChangedLine'
import { nameLabel } from '../../../../../../src/shared/name-label'
import { workspaceLabel } from '../../../../../../src/ui/components/workspaces/label'
import { releaseBranch } from '../../../fixtures/branches'
import { people } from '../../../fixtures/members'
import { pullRequest } from '../../../fixtures/pullRequests'
import { workspaceSessions } from '../../../fixtures/sessions'
import { checkoutAutocomplete } from '../../../fixtures/workspaces'
import { sessionChip } from './SessionChip.mockup'

const [autocomplete, debounce] = workspaceSessions

/** The chip of a session of Checkout address autocomplete. */
function chip(title: string | null) {
  return (
    <sessionChip.Component
      moklyInstance="target-session"
      session={{
        workspace: {
          label: workspaceLabel(checkoutAutocomplete.number),
          status: 'ready',
          github: null,
        },
        title: nameLabel(title),
      }}
    />
  )
}

/**
 * The note of a new target branch in a session, registered with Mokly. A
 * call takes the chip of the session of the agent in the `session` slot.
 */
export const targetChangedLine = defineComponent({
  slug: 'target-changed-line',
  title: 'Target changed line',
  description:
    'The note of a new target branch at its place in a session, centred and muted, with the icon of a pull request and the new target in code type. A new base of the open pull request on GitHub names the pull request, as a link with the arrow of a link to GitHub. A call of an agent names the member who sent the message, "You" for that member, and ends with the chip of the session of the agent. Its own page shows the note of a change on GitHub.',
  relatedDocs: ['docs/mockups/design-bar.md'],
  propSchema: {
    type: 'object',
    additionalProperties: false,
    required: ['target', 'source'],
    properties: {
      target: { type: 'string' },
      /** A call, with the session in the `session` slot, or GitHub. */
      source: {
        anyOf: [
          {
            type: 'object',
            additionalProperties: false,
            required: ['kind', 'who'],
            properties: { kind: { const: 'call' }, who: { type: 'string' } },
          },
          {
            type: 'object',
            additionalProperties: false,
            required: ['kind', 'number'],
            properties: {
              kind: { const: 'github' },
              number: { type: 'integer', minimum: 1 },
              /** The address of the pull request, when the link opens it. */
              href: { type: 'string' },
            },
          },
        ],
      },
    },
  } as const,
  slots: ['session'],
  props: {
    target: releaseBranch,
    source: { kind: 'github', number: pullRequest.number },
  },
  render: (props) => (
    <TargetChangedLine
      source={
        props.source.kind === 'github'
          ? props.source
          : { kind: 'call', who: props.source.who, session: props.session }
      }
      target={props.target}
    />
  ),
  variants: [
    {
      slug: 'call',
      title: 'A call',
      description:
        'The note of a call of an agent, as the member who sent the message reads it: "You", the new target, and the chip of the session of the agent.',
      props: { source: { kind: 'call', who: 'You' } },
      slots: { session: chip(autocomplete.title) },
    },
    {
      slug: 'by-member',
      title: 'A call of another member',
      description:
        'The note of a call that Priya asked for in the second session, with her name and the chip of that session.',
      props: { source: { kind: 'call', who: people.priya.name } },
      slots: { session: chip(debounce.title) },
    },
  ],
})
