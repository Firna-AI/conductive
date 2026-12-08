import type { ReactNode } from 'react'
import { getStartedSignInLinks } from '../antigravityPaths'
import type { OpenAgentForm } from '../components/settings/AgentList'
import type { GoogleAccountState } from '../components/settings/AntigravitySection'
import { antigravityCopy } from '../components/settings/antigravityCopy'
import { agentList } from '../entries/components/settings/AgentList.mockup'
import { section } from '../entries/components/settings/Section.mockup'
import { defined } from '../defined'
import { defaultChoice } from '../fixtures/agents'
import type { FirstBuildState } from '../fixtures/computer'
import { googleSignInCauses } from '../fixtures/googleSignIns'
import type { AgentLogins } from '../fixtures/logins'
import { acmeLoginUse } from '../fixtures/orgLogins'
import { paths } from '../paths'
import { getStartedCopy as copy } from '../../../../src/ui/screens/getStartedCopy'
import {
  type GetStartedPerson,
  type GetStartedStep,
  setupOrgOf,
  stepDone,
} from './getStartedSteps'

/**
 * Whether the person has connected an agent, or has no login of their own
 * in an org whose org login serves an agent, so the person needs none
 * (decision 4 of the org logins plan). A Google sign-in has a state of its
 * own, `GoogleAccountState`, because a sign-in computer runs it.
 */
export const agentStates = ['none', 'connected', 'org'] as const

export type AgentState = (typeof agentStates)[number]

/** The page after Connect, which shows the first build in its state. */
const connectedPaths: Readonly<Record<FirstBuildState, string>> = {
  running: paths.getStartedPreparing,
  succeeded: paths.getStartedConnected,
  failed: paths.getStartedBuildFailed,
  none: paths.getStartedNoBuild,
}

/**
 * Connect Claude, Codex, or Antigravity (Antigravity decision 5). A
 * connected agent is Claude with a subscription token, and it can come
 * before the org. The default model is Claude's, so the form of Claude
 * opens when the step is next. Antigravity ends the list with Sign in to
 * Google, which starts a sign-in computer, and its steps open under its
 * row in place of the form of Claude. A Google sign-in completes the step,
 * as a login of Claude or Codex does, so the words of the step name the
 * Google account too.
 *
 * A person without a login of their own, in an org whose org login serves
 * an agent, needs no login (decision 4 of the org logins plan). The step is
 * then done, and a line under that agent names the org login, such as
 * "Acme's login". No form opens, and the person can still connect their
 * own login here or in the account.
 */
export function AgentStep(props: {
  step: GetStartedStep
  agent: AgentState
  google: GoogleAccountState
  build: FirstBuildState
  person: GetStartedPerson
}) {
  const connected = props.agent === 'connected'
  const org = props.agent === 'org'
  const google = props.google === 'signed-in'
  const orgName = setupOrgOf[props.person].name
  const logins: AgentLogins = connected ? { claude: { kind: 'token' } } : {}
  const form: OpenAgentForm | undefined =
    props.agent === 'none' && props.step === 'done' && props.google === 'none'
      ? {
          agent: defaultChoice.agent,
          connectTo: connectedPaths[props.build],
          cancel: false,
        }
      : undefined
  let status: ReactNode
  if (connected || google) status = stepDone(copy.agent.done, 'agent-done')
  if (org) status = stepDone(copy.agent.orgDone, 'agent-done')
  return (
    <section.Component
      description={
        org
          ? copy.agent.orgDescription(orgName)
          : antigravityCopy.getStartedAgent
      }
      moklyInstance="agent"
      title={antigravityCopy.getStartedTitle}
      {...defined({ status })}
    >
      <agentList.Component
        google={{
          state: props.google,
          links: getStartedSignInLinks,
          ...defined({
            cause:
              props.google === 'failed'
                ? googleSignInCauses.computer
                : undefined,
          }),
        }}
        logins={logins}
        moklyInstance="agent-list"
        {...defined({ form, orgLogins: org ? acmeLoginUse() : undefined })}
      />
    </section.Component>
  )
}

/**
 * Whether the agent step is done: an agent is connected, the org login of
 * the org serves one, or the person signed in to Google.
 */
export function agentStepDone(
  agent: AgentState,
  google: GoogleAccountState,
): boolean {
  return agent !== 'none' || google === 'signed-in'
}
