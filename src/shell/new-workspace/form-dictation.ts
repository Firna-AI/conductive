import type { RefObject } from 'react'
import type { NewWorkspaceModel } from '../../app/new-workspace-model'
import type { FieldHandle } from '../../chat/components/chip-field/focus-plugins'
import { DictationOwner } from '../../chat/dictation/dictation-owner'
import { withDictatedEnd } from '../../chat/dictation/draft-end'
import { requestTranscription } from '../../chat/dictation/transcription'
import {
  useComposerDictation,
  type ComposerDictation,
} from '../../chat/dictation/use-dictation'
import { useOrgServices } from '../context'

/** The dictation owner of the draft of each New workspace form. */
const owners = new WeakMap<NewWorkspaceModel, DictationOwner>()

/**
 * The dictation owner of the draft of `model`: one for each model, which
 * the page and the dialog of the form share. Its recording goes to the
 * route of the org of the form. A text that comes while no form shows the
 * draft, such as after the dialog closed, goes to the end of the draft.
 * The forms wait with their create through `useDraftDictation`, so no
 * create takes the draft before its text comes, and the owner needs no
 * mark on the draft.
 */
export function useFormOwner(
  orgId: string,
  model: NewWorkspaceModel,
): DictationOwner {
  const { api } = useOrgServices(orgId)
  const known = owners.get(model)
  if (known) return known
  const owner = new DictationOwner({
    transcribe: (recording) =>
      requestTranscription(api.fetch, orgId, recording),
    append: (text) =>
      model.setText(withDictatedEnd(model.draft.get().text, text)),
    dictating: () => undefined,
  })
  owners.set(model, owner)
  return owner
}

/**
 * Dictate in a New workspace form, on the page or in the dialog, for the
 * owner of `useFormOwner`. Dictate is off while the field takes no input,
 * such as while a create runs.
 */
export function useFormDictation(options: {
  orgId: string
  model: NewWorkspaceModel
  field: RefObject<FieldHandle | null>
  editable: boolean
}): ComposerDictation {
  return useComposerDictation({
    owner: useFormOwner(options.orgId, options.model),
    field: options.field,
    editable: options.editable,
  })
}
