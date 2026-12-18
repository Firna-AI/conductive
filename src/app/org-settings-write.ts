import {
  orgSettingsPaths,
  type UpdateOrgSettingsRequest,
} from '../shared/org-settings'
import { readSettings } from './api/read-settings'
import type { OrgModel } from './org-model'

/**
 * Saves a change of the settings of an org, such as a script or the skills
 * repository. The answer gives the settings that the Worker holds, which
 * every tab of the org then shows.
 */
export async function writeOrgSettings(
  org: OrgModel,
  request: UpdateOrgSettingsRequest,
): Promise<void> {
  await org.resources.settings.save(() =>
    org.services.api.send(
      'PATCH',
      orgSettingsPaths.settings(org.orgId),
      request,
      readSettings,
    ),
  )
}
