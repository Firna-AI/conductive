import { agents, type LoginAgentKey } from '../../fixtures/agents'
import type { EndpointLogin } from '../../fixtures/logins'
import { actionButton } from '../../entries/components/common/actions.mockup'
import { loginLabels } from '../../../../../src/ui/components/settings/agentConnectCopy'
import type { LoginOwner } from '../../../../../src/ui/components/settings/EndpointModels'
import { endpointModels } from '../../entries/components/settings/EndpointModels.mockup'
import {
  endpointAddressNote,
  endpointReadFailed,
} from '../../entries/components/settings/EndpointRead.mockup'
import { endpointReadCopy as copy } from '../../../../../src/ui/components/settings/endpointReadCopy'
import { loginEndpoint } from '../../entries/components/settings/LoginEndpoint.mockup'
import { defined } from '../../defined'
import { SavedModelList } from './SavedModelList'

/**
 * The lines under the row of an own endpoint login: its kind with the host
 * of its endpoint, the models that the owner saved with the login, the note
 * after a save that added `/v1` to the address, the warning after a model
 * list read that failed, and the models of the app that the last list
 * leaves out. The row has one Refresh, which reads the list again: beside
 * the warning after a read that failed, or else beside the models.
 *
 * The Agents tab of the org settings draws an org endpoint with the same
 * lines, from a design call of 17 November 2026 in the org logins plan.
 * There `owner` is `org`, so the model line names the pickers on the
 * login. `readOnly` shows only the kind, the host, and the saved models,
 * to a person who cannot change the login, such as a member who is not an
 * admin. The note and the warning answer a save or a Refresh, which only an
 * admin makes, and only an admin sees the model list of the endpoint and
 * Refresh. The saved models are not a secret, and the pickers of each
 * member on the login offer them.
 */
export function EndpointDetails(props: {
  agent: LoginAgentKey
  login: EndpointLogin
  owner?: LoginOwner
  readOnly?: boolean
}) {
  const { login } = props
  const endpoint = (
    <loginEndpoint.Component
      host={login.host}
      kind={loginLabels[props.agent].endpoint}
      moklyInstance="endpoint"
    />
  )
  const saved = login.modelList ? (
    <SavedModelList models={login.modelList} owner={props.owner} />
  ) : null
  if (props.readOnly) {
    return (
      <>
        {endpoint}
        {saved}
      </>
    )
  }
  const refresh = (
    <actionButton.Component
      accessibilityLabel={copy.refreshLabel(agents[props.agent].name)}
      icon="refresh-cw"
      moklyInstance={`refresh-${props.agent}`}
    >
      {copy.refresh}
    </actionButton.Component>
  )
  return (
    <>
      {endpoint}
      {saved}
      {login.addedV1 ? (
        <endpointAddressNote.Component moklyInstance="address-note" />
      ) : null}
      {login.readFailed ? (
        <endpointReadFailed.Component
          moklyInstance="read-failed"
          refresh={refresh}
        />
      ) : null}
      {login.models ? (
        <endpointModels.Component
          check={login.models}
          moklyInstance="models"
          {...defined({
            owner: props.owner,
            refresh: login.readFailed ? undefined : refresh,
          })}
        />
      ) : null}
    </>
  )
}
