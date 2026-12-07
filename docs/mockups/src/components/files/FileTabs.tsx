import type { BannerState } from '../../../../../src/ui/components/workspace/barModel'
import { checkingText } from '../../../../../src/ui/components/files/listNoticeCopy'
import { checksPaths, paths } from '../../paths'
import { linkTabs } from '../../entries/components/common/LinkTabs.mockup'
import { panelBar } from '../../entries/components/workspace/PanelBar.mockup'
import type { FileList } from './FilesPanel'

/**
 * The All files, Changes, and Checks tabs, as links. `changes` is the count
 * of the Changes tab: the files of the whole change. While the lists of the
 * workspace are limited, `ScreenLink` opens the limited pages of All files
 * and Changes, and Checks keeps its page. While a newer list can come,
 * `updating` puts a small spinner after All files and after the count of
 * Changes, because one scan gives both lists.
 */
export function FileTabs(props: {
  view: FileList
  changes: number
  banner: BannerState
  updating?: boolean
}) {
  return (
    <panelBar.Component moklyInstance="files-bar">
      <linkTabs.Component
        label="Files"
        moklyInstance="files-tabs"
        tabs={[
          {
            label: 'All files',
            to: paths.filesAll,
            ...(props.updating ? { spinner: checkingText('all-files') } : {}),
            selected: props.view === 'all',
          },
          {
            label: 'Changes',
            to: paths.filesChanges,
            ...(props.changes > 0 ? { count: props.changes } : {}),
            ...(props.updating ? { spinner: checkingText('changes') } : {}),
            selected: props.view === 'changes',
          },
          {
            label: 'Checks',
            to: checksPaths[props.banner],
            selected: props.view === 'checks',
          },
        ]}
      />
    </panelBar.Component>
  )
}
