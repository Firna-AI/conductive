import type { Viewport } from '../../../../../src/ui/components/common/viewport'
import { RotateCw } from 'lucide-react'
import { paths } from '../../paths'
import { restartPaths } from '../../restartPaths'
import { ActionButton } from '../../../../../src/ui/components/common/actions'
import {
  ConfirmDialog,
  DialogText,
} from '../../../../../src/ui/components/common/ConfirmDialog'
import { Menu } from '../../../../../src/ui/components/common/Menu'
import { ScreenLink } from '../common/ScreenLink'
import { Sheet } from '../../../../../src/ui/components/common/Sheet'
import { ToastLayer } from '../common/ToastLayer'
import { restartMenu } from './HeaderState'
import { restartCopy } from '../../../../../src/ui/components/workspace/restartCopy'

/** The reason that the app gives for a Restart of a computer that stopped. */
const restartRefusal =
  'The cloud computer is not running. Open the workspace and try again.'

/** The menu of the header state on a phone, as a sheet. */
export function RestartSheet(props: { name: string }) {
  return (
    <Sheet title={props.name}>
      <Menu
        entries={restartMenu()}
        label={restartCopy.menuLabel}
        placement="sheet"
      />
    </Sheet>
  )
}

/**
 * The question before Restart. Restart ends every program, service, and
 * terminal command, and any agent turn, for every member, so it always asks
 * first, and it confirms in the danger tone, as the Stop of a service does.
 * Cancel changes nothing. Restart leads to the start that follows.
 */
export function RestartDialog(props: { viewport: Viewport }) {
  return (
    <ConfirmDialog
      actions={
        <>
          <ScreenLink asChild to={paths.app}>
            <ActionButton>Cancel</ActionButton>
          </ScreenLink>
          <ScreenLink asChild to={restartPaths.restarting}>
            <ActionButton icon={RotateCw} tone="danger">
              {restartCopy.confirmAction}
            </ActionButton>
          </ScreenLink>
        </>
      }
      title={restartCopy.confirmTitle}
      viewport={props.viewport}
    >
      <DialogText>{restartCopy.confirmBody}</DialogText>
    </ConfirmDialog>
  )
}

/**
 * The toast of a Restart that the app refused, such as after the cloud
 * computer stopped while the menu was open. The workspace keeps its state,
 * and the toast gives the reason of the app.
 */
export function RestartRefusedToast(props: { viewport: Viewport }) {
  return (
    <ToastLayer
      phone={props.viewport === 'mobile'}
      toast={{
        title: restartCopy.failedToast,
        description: restartRefusal,
        tone: 'error',
      }}
    />
  )
}

/**
 * The toast after Restart when the cloud computer could not check for
 * updates. The restart goes on with the installed software.
 */
export function UpdateCheckToast(props: { viewport: Viewport }) {
  return (
    <ToastLayer
      phone={props.viewport === 'mobile'}
      toast={{
        title: restartCopy.updateCheckFailed,
        description: restartCopy.updateCheckFailedBody,
        tone: 'warning',
      }}
    />
  )
}
