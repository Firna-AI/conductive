import { useId } from 'react'
import { InputFrame } from '@firna/ui/input'
import { TriangleAlert } from 'lucide-react'
import { agents, type LoginAgentKey } from '../../fixtures/agents'
import {
  chosenModels,
  endpointLists,
  typedModels,
} from '../../fixtures/modelLists'
import { noop } from '../../../../../src/ui/noop'
import { classes } from '../../../../../src/ui/components/common/classes'
import { menu } from '../../entries/components/common/Menu.mockup'
import type { MenuEntryData } from '../../entries/components/common/menuEntries'
import type { LoginOwner } from '../../../../../src/ui/components/settings/EndpointModels'
import { useControlSizes } from '../../../../../src/ui/components/common/touch'
import { Chip } from '../automations/LoginField'
import { modelListCopy as copy } from './modelListCopy'
import form from '../../../../../src/ui/components/automations/form.module.css'
import chips from '../../../../../src/ui/components/automations/LoginField.module.css'
import styles from './ModelListField.module.css'

/**
 * What the model list field of a form shows: no model, the suggestions of
 * the endpoint list under the field with the focus, a typed model ID that
 * the list lacks, or the models that the owner typed after a read of the
 * list that failed.
 */
export type ModelListEntry = 'empty' | 'suggestions' | 'typed' | 'read-failed'

/** The label of a model ID that the operator also lists, such as "Opus 5.5". */
function labelOf(agent: LoginAgentKey, id: string): string | undefined {
  return agents[agent].models.find((model) => model.id === id)?.name
}

/**
 * The menu under the field: each model of the endpoint list, with the
 * label of the operator after a model that it lists, and the chosen models
 * marked. A typed model ID that the list lacks gets one row that adds it,
 * with a note on the risk.
 */
function suggestionsOf(
  agent: LoginAgentKey,
  entry: ModelListEntry,
): MenuEntryData[] {
  if (entry === 'typed') {
    return [
      {
        kind: 'item',
        label: copy.add(typedModels[agent]),
        icon: 'plus',
        highlighted: true,
      },
      { kind: 'note', text: copy.notListed },
    ]
  }
  if (entry !== 'suggestions') return []
  return endpointLists[agent].map((id): MenuEntryData => {
    const label = labelOf(agent, id)
    return {
      kind: 'item',
      label: id,
      ...(label === undefined ? {} : { detail: label }),
      checked: chosenModels[agent].includes(id),
    }
  })
}

/**
 * The model list field of an own endpoint form, for each agent: the model
 * IDs that the pickers on the login offer, as chips, with a text field
 * that searches the model list of the endpoint and takes a typed model ID.
 * With no model, the pickers offer each model that the endpoint lists, as
 * the hint says (OpenCode decision 4 F). `owner` names the pickers in the
 * hint: those of the owner of a personal login, or each picker on an org
 * login. After a read of the list that failed, a warning takes the place of
 * the hint, and the field takes typed model IDs only.
 */
export function ModelListField(props: {
  agent: LoginAgentKey
  entry: ModelListEntry
  owner?: LoginOwner
}) {
  const id = useId()
  const { field } = useControlSizes()
  const chosen = props.entry === 'empty' ? [] : chosenModels[props.agent]
  const suggestions = suggestionsOf(props.agent, props.entry)
  return (
    <div className={form.field}>
      <span className={form.label} id={`${id}-label`}>
        {copy.label}
      </span>
      <div className={chips.anchor}>
        <div aria-labelledby={`${id}-label`} className={chips.box} role="group">
          {chosen.map((model) => (
            <Chip key={model} label={model} />
          ))}
          <span className={classes(chips.entry, styles.entry)}>
            <InputFrame
              accessibilityLabel={copy.addLabel}
              autoCapitalize="none"
              focusIndicator="none"
              onChangeText={noop}
              placeholder={copy.placeholder}
              size={field}
              value={props.entry === 'typed' ? typedModels[props.agent] : ''}
              variant="seamless"
            />
          </span>
        </div>
        {suggestions.length > 0 ? (
          <menu.Component
            entries={suggestions}
            label={copy.suggestions}
            moklyInstance="model-suggestions"
            placement="below-start"
          />
        ) : null}
      </div>
      {props.entry === 'read-failed' ? (
        <p className={styles.warning} role="status">
          <TriangleAlert aria-hidden className={styles.icon} size={12} />
          <span>{copy.readFailed}</span>
        </p>
      ) : (
        <p className={form.hint}>{copy.hint(props.owner ?? 'personal')}</p>
      )}
    </div>
  )
}
