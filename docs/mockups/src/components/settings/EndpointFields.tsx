import { Input } from '@firna/ui/input'
import type { LoginAgentKey } from '../../fixtures/agents'
import {
  endpointApis,
  endpointHost,
  pastedKey,
  refusedEndpoint,
  typedEndpoint,
} from '../../fixtures/logins'
import { gatewayHost } from '../../fixtures/orgLogins'
import { noop } from '../../../../../src/ui/noop'
import { useControlSizes } from '../../../../../src/ui/components/common/touch'
import { agentConnectCopy } from '../../../../../src/ui/components/settings/agentConnectCopy'
import type { LoginOwner } from '../../../../../src/ui/components/settings/EndpointModels'
import { modelListField } from '../../entries/components/settings/ModelListField.mockup'
import type { ModelListEntry } from './ModelListField'
import styles from '../../../../../src/ui/components/settings/AgentConnectForm.module.css'

const copy = agentConnectCopy.endpoint

/**
 * What the endpoint field holds: nothing yet, an address that the shared
 * rule changes before the save, or an address that the rule refuses. With
 * an address, the key is in its field too, and it stays there after a
 * refusal.
 */
export type EndpointEntry = 'empty' | 'typed' | 'refused'

/** The host that the owner types: Cal's proxy, or the gateway of Acme. */
const typedHosts: Readonly<Record<LoginOwner, string>> = {
  personal: endpointHost,
  org: gatewayHost,
}

/** The address in the field of each entry. */
function addressOf(
  agent: LoginAgentKey,
  entry: EndpointEntry,
  owner: LoginOwner,
): string {
  switch (entry) {
    case 'empty':
      return ''
    case 'typed':
      return typedEndpoint(agent, typedHosts[owner]).typed
    case 'refused':
      return `${refusedEndpoint.origin}${endpointApis[agent].basePath}`
  }
}

/**
 * The hint under the address: where the requests go, through the gateway
 * of the app, from the address that the form saves, or from the example
 * while the field is empty. When the rule changes the typed address, the
 * hint first names the address that the form saves.
 */
function addressHint(
  agent: LoginAgentKey,
  entry: EndpointEntry,
  owner: LoginOwner,
): string {
  const { requestPath } = endpointApis[agent]
  if (entry !== 'typed') {
    return copy.addressHint(`${copy.examples[agent]}${requestPath}`)
  }
  const { saved } = typedEndpoint(agent, typedHosts[owner])
  return copy.addressHint(`${saved}${requestPath}`, saved)
}

/**
 * The fields of an own endpoint login: the API that the endpoint must
 * serve, its address, its key, and its model list. The hint of the address
 * names the exact address of the requests, which the gateway of the app
 * sends to the endpoint. A refusal of the address takes the place of that
 * hint. The pickers on the login offer the models of the model list field,
 * or with none, each model that the endpoint lists (OpenCode decision 4 F),
 * so the text names no model. `modelList` is what the model list field
 * shows, by default no model. `owner` names its pickers, and it sets the
 * typed address: Cal's proxy, or the gateway of Acme on an org login.
 */
export function EndpointFields(props: {
  agent: LoginAgentKey
  entry: EndpointEntry
  keyHint: string
  modelList?: ModelListEntry
  owner?: LoginOwner
}) {
  const { field } = useControlSizes()
  const refused = props.entry === 'refused'
  const owner = props.owner ?? 'personal'
  return (
    <>
      <p className={styles.text}>{copy.serves(props.agent)}</p>
      <Input
        autoCapitalize="none"
        autoComplete="off"
        autoCorrect={false}
        error={refused ? refusedEndpoint.cause : null}
        hint={
          refused ? undefined : addressHint(props.agent, props.entry, owner)
        }
        inputMode="url"
        label={copy.addressLabel}
        onChangeText={noop}
        placeholder={copy.examples[props.agent]}
        size={field}
        value={addressOf(props.agent, props.entry, owner)}
      />
      <Input
        autoComplete="off"
        hint={props.keyHint}
        label={copy.keyLabel}
        onChangeText={noop}
        placeholder={agentConnectCopy.key.placeholder}
        secureTextEntry
        size={field}
        value={props.entry === 'empty' ? '' : pastedKey}
      />
      <modelListField.Component
        agent={props.agent}
        entry={props.modelList ?? 'empty'}
        moklyInstance="model-list"
        owner={owner}
      />
    </>
  )
}
