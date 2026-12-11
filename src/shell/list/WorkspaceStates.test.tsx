import { describe, expect, test } from 'vitest'
import { WorkspaceModel } from '../../app/workspace-model'
import { ChatController } from '../../chat/state/controller'
import { FakeApiServer } from '../../test-support/fake-api'
import { FAKE_IDS, fakeUser } from '../../test-support/fixtures/core'
import { renderScreen, startedApp, textOf } from '../test-render'
import { sandboxState } from '../workspace/features'
import { TerminalFocus } from '../workspace/tools/terminal-focus'
import { ToolEvents } from '../workspace/tools/tool-events'
import { WorkspaceHeader } from '../workspace/WorkspaceHeader'
import { WorkspaceSkills } from '../workspace/workspace-skills'
import markStyles from '../../ui/components/workspaces/WorkspaceMark.module.css'
import { OrgList } from './OrgList'

/**
 * How many cells of the list mark before the name of a row run the light.
 * The mark comes just before the name in its row.
 */
function chasingCells(html: string, name: string): number {
  const at = html.indexOf(name)
  expect(at).toBeGreaterThan(-1)
  const mark = html.lastIndexOf(markStyles.mark, at)
  return html.slice(mark, at).split(markStyles.chase).length - 1
}

describe('workspace states', () => {
  test('the list mark of a start runs its light only while a message waits', async () => {
    const app = await startedApp(
      new FakeApiServer({ workspaceState: 'starting' }),
    )
    await app.org(FAKE_IDS.org).reload('list')
    const html = renderScreen(
      app,
      <OrgList
        orgId={FAKE_IDS.org}
        selectedId={null}
        variant="sidebar"
        viewer={fakeUser}
      />,
    )
    // The fixture of this new workspace holds a waiting first message.
    expect(chasingCells(html, 'Dark mode for emails')).toBe(8)
    // The open workspace resumes, and no message waits.
    expect(chasingCells(html, 'Checkout address autocomplete')).toBe(0)
  })

  test('a workspace that needs input says it in its row after the GitHub state of its bar, and in its header without that state, and its cloud computer is ready', async () => {
    const app = await startedApp(
      new FakeApiServer({ workspaceState: 'input', banner: 'checks-failed' }),
    )
    const org = app.org(FAKE_IDS.org)
    await org.reload('list')
    const row = textOf(
      renderScreen(
        app,
        <OrgList
          orgId={FAKE_IDS.org}
          selectedId={null}
          variant="sidebar"
          viewer={fakeUser}
        />,
      ),
    )
    expect(row).toContain(
      'Checkout address autocomplete 6m , Checks failed, Needs input',
    )
    const open = new WorkspaceModel(org, FAKE_IDS.workspace)
    await open.open()
    open.close()
    const detail = open.detail.get()
    expect(detail).toMatchObject({
      state: 'ready',
      value: { workspace: { state: 'input' } },
    })
    if (detail.state !== 'ready') throw new Error('The workspace did not open.')
    const { workspace } = detail.value
    const chat = new ChatController({
      target: { orgId: FAKE_IDS.org, workspaceId: FAKE_IDS.workspace },
      client: app.services.api,
      subscribe: () => () => undefined,
    })
    const header = textOf(
      renderScreen(
        app,
        <WorkspaceHeader
          context={{
            org: { id: FAKE_IDS.org, name: 'Acme', role: 'admin' },
            workspace,
            viewer: fakeUser,
            sandbox: sandboxState(workspace),
            readOnly: false,
            removed: false,
            panel: null,
            resumingAtOpen: false,
            resuming: false,
            // The header offers no Resume, so it never runs.
            resume: {
              run: () => undefined,
              pending: false,
              error: null,
              reset: () => undefined,
            },
            viewport: 'desktop',
            view: [],
            stream: open.stream,
            // The header reads no saved view, no chat, no tool events, and
            // no skills, so the chat never starts and neither store follows
            // a stream.
            savedView: chat,
            chat,
            toolEvents: new ToolEvents().subscribe,
            skills: new WorkspaceSkills(),
            terminalFocus: new TerminalFocus(),
            archive: null,
            restore: null,
            running: null,
            onReassigned: () => undefined,
          }}
        />,
      ),
    )
    expect(header).toContain('Cal , owner of the workspace Needs input')
    expect(header).not.toContain('Checks failed')
    expect(sandboxState(workspace)).toBe('ready')
  })
})
