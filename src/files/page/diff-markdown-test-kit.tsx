import { act, useState } from 'react'
import type { FileResponse } from '../../shared/generated/FileResponse'
import { requestLines } from '../../app/test-kit'
import { filePaths } from '../../shared/files'
import { accessibleName } from '../../test-support/dom-queries'
import type { FakeApiServer } from '../../test-support/fake-api'
import { FAKE_IDS } from '../../test-support/fixtures/core'
import { testNavigation } from '../files-test-kit'
import type { WorkspaceFiles } from '../model/files-store'
import {
  heldFetch,
  mountRoot,
  shownRows,
  startedFiles,
} from '../mount-test-kit'
import type { DiffTab, FilesNavigation } from '../navigation'
import { DiffPage } from './DiffPage'
import type { FileActionTargets } from './file-actions'

/**
 * Test kit of the Preview of the diff tab of a Markdown file, for the
 * mounted tests of the diff page. Tests only.
 */

const { org, workspace: id } = FAKE_IDS

/** Stands in for the shell: it shows each diff tab that the page navigates to. */
function Shell(props: {
  files: WorkspaceFiles
  first: DiffTab
  navigation: FilesNavigation
  targets?: FileActionTargets
}) {
  const [tab, setTab] = useState(props.first)
  const navigation: FilesNavigation = {
    href: props.navigation.href,
    navigate: (target) => {
      props.navigation.navigate(target)
      if (target.kind === 'diff') setTab(target)
    },
    keep: props.navigation.keep,
  }
  return (
    <DiffPage
      files={props.files}
      layout="desktop"
      navigation={navigation}
      tab={tab}
      targets={props.targets}
    />
  )
}

/** The read of a Markdown file, as the file tab reads it. */
export function markdownFile(path: string, content: string): FileResponse {
  return {
    path,
    mediaType: 'text/markdown',
    encoding: 'utf-8',
    content,
    sizeBytes: new TextEncoder().encode(content).byteLength,
  }
}

/**
 * The diff tab of `path` in Preview, over a started store, after the diff
 * reply and the file read. No list names the path, so the file read of
 * Preview starts only after the diff reply.
 */
export async function mountedPreview(
  server: FakeApiServer,
  path: string,
  targets?: FileActionTargets,
) {
  const held = heldFetch(server)
  const files = await startedFiles(server, held)
  const navigation = testNavigation()
  const view = mountRoot()
  view.render(
    <Shell
      files={files}
      first={{ kind: 'diff', path, mode: 'preview' }}
      navigation={navigation}
      targets={targets}
    />,
  )
  const release = () =>
    act(async () => {
      await held.release()
    })
  await release()
  await release()
  const fileReads = () =>
    requestLines(server).filter(
      (line) => line === `GET ${filePaths.content(org, id, path)}`,
    ).length
  return { view, navigation, files, release, fileReads }
}

/**
 * The headings of the rendered text, the rows of the diff, the checked
 * view, and the actions of the header: Download, the changed lines, and
 * whether Copy works.
 */
export function page(container: HTMLElement) {
  const header = container.querySelector('section > div:first-child')
  const copy = header?.querySelector<HTMLButtonElement>(
    'button[aria-label^="Copy"]',
  )
  return {
    headings: [...container.querySelectorAll('h1')].map((h1) => h1.textContent),
    rows: shownRows(container).length,
    checked: [...container.querySelectorAll('[aria-checked="true"]')].map(
      accessibleName,
    ),
    header: [
      ...(header?.querySelectorAll(
        'button[aria-label^="Download"], [role="img"]',
      ) ?? []),
    ].map(accessibleName),
    copies: copy ? !copy.disabled : null,
  }
}
