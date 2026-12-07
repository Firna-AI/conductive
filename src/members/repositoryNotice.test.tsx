import { describe, expect, it } from 'vitest'
import type {
  BuildsResponse,
  ImageBuild,
  OrgSettings,
} from '../shared/org-settings'
import { FakeApiServer } from '../test-support/fake-api'
import { createMembersApi } from './api/client'
import { check } from './markupCheck.test-support'
import { MemberComputerView } from './MemberComputerView'
import { MemberRepositoriesTab } from './MemberRepositoriesTab'
import noticeStyles from './ui/Notice.module.css'

const now = Date.UTC(2026, 10, 10, 12)

/**
 * Acme saved a skills repository, whose lookup lists one skill, so the
 * Skills section names no admin, and only a notice of the builds can.
 */
const settings: OrgSettings = {
  installScript: 'npm ci',
  startupScript: '',
  skillsRepository: 'acme/agent-skills',
  envVars: [],
  updatedAt: 0,
}
const skills = {
  repository: 'acme/agent-skills',
  skills: ['testing'],
  notice: null,
  clashes: [],
}

function build(
  id: string,
  state: ImageBuild['state'],
  ago: number,
): ImageBuild {
  const ended = state !== 'running'
  return {
    id,
    orgId: 'acme',
    kind: 'build',
    state,
    startedAt: now - ago,
    completedAt: ended ? now - ago + 60_000 : null,
    durationMs: ended ? 60_000 : null,
    error: null,
    storageTotalBytes: null,
    storageFreeBytes: null,
  }
}

const good = build('good', 'succeeded', 3_600_000)
const dashboard = { id: 'admin-dashboard', fullName: 'acme/admin-dashboard' }
const marketing = { id: 'marketing-site', fullName: 'acme/marketing-site' }

/** The builds of Acme after its good build, with the changes it lacks. */
function builds(
  newer: readonly ImageBuild[],
  changes: Partial<BuildsResponse['changes']>,
): BuildsResponse {
  return {
    builds: [...newer, good],
    currentImageBuildId: good.id,
    changes: {
      installScript: false,
      addedRepositories: [],
      removedRepositories: [],
      ...changes,
    },
  }
}

const org = { id: 'acme', name: 'Acme', role: 'member' } as const
const intro = 'every repository of the org. Only an admin can change it.'

function computer(shown: BuildsResponse, suspended = false) {
  return (
    <MemberComputerView
      builds={shown}
      log={[]}
      now={now}
      onRetrySkills={() => undefined}
      org={org}
      settings={settings}
      skills={{ status: 'ready', value: skills }}
      suspended={suspended}
      timeZone="UTC"
      viewport="desktop"
    />
  )
}

describe('the repository notice of a member', () => {
  it('shows_under_the_intro_of_the_cloud_computer_tab_without_a_button_and_keeps_the_history_closed', () => {
    const failed = builds([build('add', 'failed', 600_000)], {
      addedRepositories: [dashboard],
    })
    const cases = [
      {
        name: 'failed build',
        element: computer(failed),
        present: [
          `${intro} The last build failed acme/admin-dashboard is ready after a build succeeds. An admin can try it again.`,
        ],
        absent: ['Try again', 'Build computer', noticeStyles.busy, 'open=""'],
      },
      {
        name: 'build runs',
        element: computer(
          builds([build('add', 'running', 60_000)], {
            addedRepositories: [dashboard],
          }),
        ),
        present: [
          `${intro} acme/admin-dashboard is ready after the build`,
          noticeStyles.busy,
        ],
        absent: ['An admin can', 'open=""'],
      },
      {
        name: 'removal waits',
        element: computer(builds([], { removedRepositories: [marketing] })),
        present: [
          `${intro} acme/marketing-site leaves at the next build An admin can start the build.`,
        ],
        absent: ['Build computer', 'open=""'],
      },
      {
        name: 'suspended org',
        element: computer(failed, true),
        present: [
          'The last build failed acme/admin-dashboard is ready after a build succeeds.',
        ],
        absent: ['An admin can'],
      },
      {
        name: 'no change',
        element: computer(builds([], {})),
        present: ['open=""'],
        absent: ['is ready after', 'leaves at'],
      },
    ]
    for (const item of cases) {
      expect({
        case: item.name,
        ...check(item.element, item.present, item.absent),
      }).toEqual({ case: item.name, missing: [], unwanted: [] })
    }
  })

  it('shows_above_the_list_of_the_read_only_repositories_tab', () => {
    const api = createMembersApi(new FakeApiServer().fetch)
    const tab = (shown?: BuildsResponse) => (
      <MemberRepositoriesTab
        api={api}
        builds={shown}
        org={org}
        viewport="desktop"
      />
    )
    const removal = builds([], { removedRepositories: [marketing] })
    expect({
      removal: check(
        tab(removal),
        [
          'Only an admin can change them. acme/marketing-site leaves at the next build An admin can start the build.',
        ],
        ['Build computer'],
      ),
      loading: check(tab(), [], ['leaves at']),
    }).toEqual({
      removal: { missing: [], unwanted: [] },
      loading: { missing: [], unwanted: [] },
    })
  })
})
