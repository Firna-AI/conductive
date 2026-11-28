import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import type { BranchChangedFile } from '../../shared/generated/BranchChangedFile'
import { FILE_CHANGES_REPORT_MAX_FILES, filePaths } from '../../shared/files'
import { FakeApiServer } from '../../test-support/fake-api'
import { FAKE_IDS } from '../../test-support/fixtures/core'
import { filesFor, slow, startFiles, testNavigation } from '../files-test-kit'
import { FilesPanel } from './FilesPanel'

it(
  'draws a diff link for every file of a complete list longer than the report limit',
  slow,
  async () => {
    // An older runner sends complete lists with no limit and no omitted
    // totals. The list passes the limit of a new runner by one file.
    const count = FILE_CHANGES_REPORT_MAX_FILES + 1
    const paths = Array.from(
      { length: count },
      (_, index) => `src/generated/file-${String(index).padStart(5, '0')}.ts`,
    )
    const rows: BranchChangedFile[] = paths.map((path) => ({
      path,
      change: 'modified',
      added: 1,
      removed: 0,
      uncommitted: false,
    }))
    const server = new FakeApiServer()
    server.json('GET', filePaths.changes(FAKE_IDS.org, FAKE_IDS.workspace), {
      baseBranch: 'main',
      files: rows,
      summary: { files: count, added: count, removed: 0 },
    })
    const files = filesFor(server, (after, listener) =>
      server.events.subscribe(
        Math.max(after, server.events.history().throughEventNumber),
        listener,
      ),
    )
    await startFiles(files)
    const html = renderToStaticMarkup(
      <FilesPanel
        activeTab={null}
        files={files}
        layout="desktop"
        list="changes"
        navigation={testNavigation()}
      />,
    )

    const links = [...html.matchAll(/href="\/diff\/([^"]+)"/g)].map(
      (match) => match[1],
    )
    expect(links).toEqual(paths)
    expect(html).not.toContain('role="note"')
  },
)
