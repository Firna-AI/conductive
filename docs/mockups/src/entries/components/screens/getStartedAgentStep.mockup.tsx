import { defineComponent } from '@mokly/mokly'
import { googleAccountStates } from '../../../components/settings/AntigravitySection'
import { AgentStep, agentStates } from '../../../screens/getStartedAgentStep'
import { buildSchema, personSchema, stepSchema } from './getStartedSteps.mockup'

/** The agent step of Get started, registered with Mokly. */
export const agentStep = defineComponent({
  slug: 'agent-step',
  title: 'Agent step',
  description:
    'The agent step of Get started: Connect Claude, Codex, or Antigravity. Its words say that the agents run on the own Claude, OpenAI, or Google account of the person, or on their own endpoint. Antigravity ends the list with Sign in to Google, which starts a sign-in computer, and its steps open under its row. A connected agent or a Google sign-in can come before the org, and either completes the step. When the step is next, the form of Claude opens. A person without a login of their own, in an org whose org login serves an agent, needs none: the step says Ready, and a line under the agent names the org login. Its own page shows the step before the org exists.',
  relatedDocs: ['docs/mockups/orgs-and-logins.md'],
  propSchema: {
    type: 'object',
    additionalProperties: false,
    required: ['step', 'agent', 'google', 'build', 'person'],
    properties: {
      step: stepSchema,
      /** An agent is connected, or the org login of the org serves one. */
      agent: { enum: agentStates },
      /** The Google sign-in of the person, or a step of a sign-in. */
      google: { enum: googleAccountStates },
      build: buildSchema,
      person: personSchema,
    },
  } as const,
  props: {
    step: 'install',
    agent: 'none',
    google: 'none',
    build: 'running',
    person: 'cal',
  },
  render: (props) => (
    <AgentStep
      agent={props.agent}
      build={props.build}
      google={props.google}
      person={props.person}
      step={props.step}
    />
  ),
  variants: [
    {
      slug: 'next',
      title: 'Next step',
      description: 'The last step, with the form of Claude open.',
      props: { step: 'done' },
    },
    {
      slug: 'connected',
      title: 'Connected',
      description: 'Claude connected with a subscription token: Done.',
      props: { step: 'done', agent: 'connected' },
    },
    {
      slug: 'google',
      title: 'Google sign-in',
      description:
        'Only a Google sign-in, with Signed in and the Google account under Antigravity: the step is done.',
      props: { step: 'done', google: 'signed-in' },
    },
    {
      slug: 'org-login',
      title: 'Org login',
      description:
        "Priya has no login of her own, and Acme's org login serves Claude: Ready, with the line under Claude.",
      props: { step: 'done', agent: 'org', person: 'priya' },
    },
  ],
})
