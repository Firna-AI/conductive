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
 * Resolves the link address of a pressed preview link,
 * `preview/link/<previewId>`, while the sandbox runs. Only this address
 * reads the state of a preview, so a page whose preview ended, such as
 * after Close, opens no new preview by itself. Each outcome replaces the
 * link address, with no new history entry:
 *
 * - A preview in the loaded list, or one that the read finds open, gives
 *   the address of that preview. The read adds an open preview to the list.
 * - An ended preview gives the address of its port, which opens a new
 *   preview of the port, as a local address does.
 * - A preview that the workspace never had, and a failed read, give the
 *   address of the tool, where the member picks the server.
 *
 * On desktop, each answer other than an open preview also shows the right
 * column.
 * A move to another address before the answer keeps that address.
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
  const linkId = runs && place?.tool === 'preview' ? place.linkId : null
  const listed =
    linkId !== null &&
    visiblePreviews(state).some((preview) => preview.id === linkId)
  const ready = state.load === null
  const asked = useRef<string | null>(null)
  const shown = useRef<string | null>(null)

  useEffect(() => {
    shown.current = linkId
    if (linkId === null) asked.current = null
  }, [linkId])

  useEffect(() => {
    if (linkId === null || !ready || asked.current === linkId) return
    asked.current = linkId
    const previewHref = toolHref(orgId, workspaceId, 'preview', linkId)
    if (listed) {
      navigation.replace(previewHref)
      return
    }
    const workspace = { orgId, workspaceId, fetch }
    void readPreviewState(workspace, linkId).then((result) => {
      const answer = result.ok ? result.value : null
      if (answer?.state === 'open') {
        store.dispatch({ type: 'found', preview: answer.preview })
      }
      if (shown.current !== linkId) return
      if (answer?.state === 'open') {
        navigation.replace(previewHref)
        return
      }
      if (!phone) panels?.rightShown.set(true)
      navigation.replace(
        answer?.state === 'ended'
          ? previewPortHref(orgId, workspaceId, answer.port)
          : toolHref(orgId, workspaceId, 'preview'),
      )
    })
  }, [
    linkId,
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
