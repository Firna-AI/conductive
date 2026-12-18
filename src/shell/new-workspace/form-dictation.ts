import type { RefObject } from 'react'
import type { NewWorkspaceModel } from '../../app/new-workspace-model'
import type { FieldHandle } from '../../chat/components/chip-field/focus-plugins'
import { withDictatedEnd } from '../../chat/dictation/draft-end'
import { requestTranscription } from '../../chat/dictation/transcription'
import {
  useComposerDictation,
  type ComposerDictation,
} from '../../chat/dictation/use-dictation'
import { useOrgServices } from '../context'

/**
 * Dictate in a New workspace form, on the page or in the dialog, which
 * share the draft of `model`. The recording goes to the route of the org of
 * the form. A text that comes while no form shows the draft, such as after
 * the dialog closed, goes to the end of the draft. Each form waits with its
 * create while a recording of the draft or its transcription runs, so no
 * create takes the draft before its text comes. Dictate is off while the
 * field takes no input, such as while a create runs.
 */
export function useFormDictation(options: {
  orgId: string
  model: NewWorkspaceModel
  field: RefObject<FieldHandle | null>
  editable: boolean
}): ComposerDictation {
  const { orgId, model } = options
  const { api } = useOrgServices(orgId)
  return useComposerDictation({
    owner: model,
    field: options.field,
    editable: options.editable,
    transcribe: (recording) =>
      requestTranscription(api.fetch, orgId, recording),
    append: (text) =>
      model.setText(withDictatedEnd(model.draft.get().text, text)),
  })
}
