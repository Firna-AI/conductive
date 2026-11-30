import { FileBox, FileDiff } from 'lucide-react'
import type { DiffResponse } from '../../shared/generated/DiffResponse'
import { DiffView } from '../diff/DiffView'
import type { DiffRow } from '../diff/parse-patch'
import { splitPath, type FilesNavigation } from '../navigation'
import { ActionLink } from '../ui/actions'
import { EmptyState } from '../ui/EmptyState'

/**
 * The diff of a changed file on its page: the rows of a text diff, with the
 * syntax colours of the file, or a note that no line changed. A binary diff
 * shows that the file changed, with a link to its file tab, unless the
 * change deletes the file.
 */
export function DiffContent(props: {
  path: string
  diff: DiffResponse
  rows: readonly DiffRow[]
  deleted: boolean
  navigation: FilesNavigation
}) {
  const { path, diff, rows } = props
  if (diff.binary) {
    return (
      <EmptyState
        action={
          props.deleted ? undefined : (
            <ActionLink
              navigation={props.navigation}
              to={{ kind: 'file', path, mode: 'preview' }}
            >
              Open the file
            </ActionLink>
          )
        }
        icon={FileBox}
        title="This binary file changed"
      />
    )
  }
  if (rows.length === 0) {
    return <EmptyState icon={FileDiff} title="The lines did not change" />
  }
  return (
    <DiffView
      name={splitPath(path).name}
      newContent={diff.newContent}
      oldContent={diff.oldContent}
      rows={rows}
    />
  )
}
