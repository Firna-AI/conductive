import { actionButton } from '../entries/components/common/actions.mockup'
import { ScreenLink } from '../components/common/ScreenLink'
import { statusText } from '../entries/components/common/StatusText.mockup'
import {
  section,
  sectionText,
} from '../entries/components/settings/Section.mockup'
import type { FirstBuildState } from '../fixtures/computer'
import type { PersonKey } from '../fixtures/members'
import { orgWithLogin } from '../fixtures/orgLogins'
import {
  firstInstallation,
  type installations,
  memberInstallation,
  type OrgKey,
} from '../fixtures/orgs'
import { acmeRepositories, newOrg } from '../fixtures/repositories'
import { paths } from '../paths'
import { orgBuildActions } from './getStartedBuild'
import { orgBuild } from '../entries/components/screens/getStartedBuild.mockup'
import { defined } from '../defined'
import { getStartedCopy as copy } from '../../../../src/ui/screens/getStartedCopy'
import styles from '../../../../src/ui/screens/GetStartedScreen.module.css'

/**
 * The GitHub App step and the org step in their order, then `done` after
 * both. The agent step has its own state, because a personal login belongs
 * to the person and not to an org.
 */
export const getStartedSteps = ['install', 'org', 'done'] as const

export type GetStartedStep = (typeof getStartedSteps)[number]

/**
 * The people whom Get started draws: Cal, who signs up, and Priya, who
 * joined Acme, and in one state left it, her last org.
 */
export const getStartedPeople = [
  'cal',
  'priya',
] as const satisfies readonly PersonKey[]

export type GetStartedPerson = (typeof getStartedPeople)[number]

/** The installation of the GitHub App that each person reaches. */
const installationOf: Readonly<
  Record<GetStartedPerson, (typeof installations)[number]>
> = {
  cal: firstInstallation,
  priya: memberInstallation,
}

/** The org of Get started once the org step is done, and its list. */
type SetupOrg = {
  key: OrgKey
  name: string
  repositories: number
  list: string
}

/**
 * The org of Get started of each person: Firna, which Cal creates at the
 * sign-up, and Acme, which Priya joined.
 */
export const setupOrgOf: Readonly<Record<GetStartedPerson, SetupOrg>> = {
  cal: {
    key: 'firna',
    name: newOrg.name,
    repositories: newOrg.repositories.filter((item) => item.used).length,
    list: paths.newOrg,
  },
  priya: {
    key: orgWithLogin.key,
    name: orgWithLogin.name,
    repositories: acmeRepositories.filter((item) => item.used).length,
    list: paths.shell,
  },
}

/** Whether Get started is past a step, which then shows as done. */
export function isPast(step: GetStartedStep, target: GetStartedStep): boolean {
  return getStartedSteps.indexOf(step) > getStartedSteps.indexOf(target)
}

/** The state of a step that is done. `name` names it for Mokly. */
export const stepDone = (label: string, name: string) => (
  <statusText.Component label={label} moklyInstance={name} tone="success" />
)

export function InstallStep(props: {
  step: GetStartedStep
  person: GetStartedPerson
}) {
  const { install } = copy
  if (!isPast(props.step, 'install')) {
    return (
      <section.Component
        actions={
          <ScreenLink asChild to={paths.getStartedInstalled}>
            <actionButton.Component
              icon="arrow-up-right"
              moklyInstance="install-github-app"
              tone="primary"
            >
              {install.action}
            </actionButton.Component>
          </ScreenLink>
        }
        description={install.description}
        moklyInstance="install"
        title={install.title}
      />
    )
  }
  const installation = installationOf[props.person]
  return (
    <section.Component
      actions={
        <actionButton.Component icon="plus" moklyInstance="install-another">
          {install.another}
        </actionButton.Component>
      }
      moklyInstance="install"
      status={stepDone(install.done, 'install-done')}
      title={install.title}
    >
      <sectionText.Component moklyInstance="installed-on">
        Installed on{' '}
        <span className={styles.strong}>{installation.account}</span>, with{' '}
        {installation.repositories} repositories.
      </sectionText.Component>
    </section.Component>
  )
}

/**
 * Create an org. Once the org exists, the step shows its first build, which
 * Create org started, with Try again after a failure. An org that the
 * person joined shows in the same way, with its cloud computer.
 */
export function OrgStep(props: {
  step: GetStartedStep
  build: FirstBuildState
  person: GetStartedPerson
}) {
  const { org } = copy
  if (isPast(props.step, 'org')) {
    const setup = setupOrgOf[props.person]
    return (
      <section.Component
        moklyInstance="org"
        status={stepDone(org.done, 'org-done')}
        title={org.title}
        {...defined({ actions: orgBuildActions(props.build) })}
      >
        <sectionText.Component moklyInstance="org-repositories">
          <span className={styles.strong}>{setup.name}</span>, with{' '}
          {setup.repositories} repositories.
        </sectionText.Component>
        <orgBuild.Component build={props.build} moklyInstance="org-build" />
      </section.Component>
    )
  }
  const next = props.step === 'org'
  const create = (
    <actionButton.Component
      disabled={!next}
      icon="plus"
      moklyInstance="create-org"
      tone={next ? 'primary' : 'secondary'}
    >
      {org.action}
    </actionButton.Component>
  )
  return (
    <section.Component
      actions={
        next ? (
          <ScreenLink asChild to={paths.createFirstOrg}>
            {create}
          </ScreenLink>
        ) : (
          create
        )
      }
      description={org.description}
      moklyInstance="org"
      title={org.title}
    />
  )
}
