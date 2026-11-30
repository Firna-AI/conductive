import { useContext, useEffect, useRef } from 'react'
import { useNavigation } from '../../../app/navigation'
import { readPreviewState } from '../../../previews/previewsApi'
import { visiblePreviews } from '../../../previews/previewsState'
import { useOrgServices } from '../../context'
import { PanelContext } from '../../layout/panels'
import type { WorkspaceContext } from '../features'
import { previewPortHref, toolHref, toolPlace } from '../tools/tool-address'
import { usePreviewsState } from './kept-previews'

/**
 * Reads the state of the preview that the address names when the loaded
 * list lacks it, such as the link of a preview that an agent opened after
 * the list loaded, or the link of a preview that ended. It reads once for
 * each new preview ID of the address, while the sandbox runs.
 *
 * An open preview joins the list, so the page of the address shows it. For
 * an ended preview, the address of its port takes the place of the address,
 * which opens a new preview of the port, as a local address does. For a
 * preview that the workspace never had, the address of the Preview tool
 * takes its place. On desktop the right column then shows. A failed read
 * changes no address.
 */
export function usePreviewLookup(context: WorkspaceContext): void {
  const { store, state } = usePreviewsState(context)
  const fetch = useOrgServices(context.org.id).api.fetch
  const navigation = useNavigation()
  const panels = useContext(PanelContext)
  const orgId = context.org.id
  const workspaceId = context.workspace.id
  const phone = context.viewport === 'phone'
  const place = toolPlace(context.view)
  const runs = context.sandbox === 'ready'
  const previewId = runs && place?.tool === 'preview' ? place.previewId : null
  const listed =
    previewId !== null &&
    visiblePreviews(state).some((preview) => preview.id === previewId)
  const ready = state.load === null
  const asked = useRef<string | null>(null)
  const shown = useRef<string | null>(null)

  useEffect(() => {
    shown.current = previewId
    if (previewId === null) asked.current = null
  }, [previewId])

  useEffect(() => {
    if (previewId === null || !ready || listed) return
    if (asked.current === previewId) return
    asked.current = previewId
    store.dispatch({ type: 'lookup', previewId })
    const workspace = { orgId, workspaceId, fetch }
    void readPreviewState(workspace, previewId).then((result) => {
      const answer = result.ok ? result.value : null
      const preview = answer?.state === 'open' ? answer.preview : null
      store.dispatch({ type: 'looked-up', previewId, preview })
      // A move to another address before the answer keeps that address.
      if (answer === null || shown.current !== previewId) return
      if (answer.state === 'open') return
      if (!phone) panels?.rightShown.set(true)
      navigation.replace(
        answer.state === 'ended'
          ? previewPortHref(orgId, workspaceId, answer.port)
          : toolHref(orgId, workspaceId, 'preview'),
      )
    })
  }, [
    previewId,
    ready,
    listed,
    store,
    orgId,
    workspaceId,
    fetch,
    phone,
    panels,
    navigation,
  ])
}
