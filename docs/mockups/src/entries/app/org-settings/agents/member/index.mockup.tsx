import { defineScreen } from '@mokly/mokly'
import { OrgSettingsScreen } from '../../../../../screens/OrgSettingsScreen'
import {
  acmeSettings,
  orgSettingsSchema,
} from '../../../../../screens/orgSettingsState'

export const orgAgentsMember = defineScreen({
  title: 'Seen by a member',
  description:
    'Priya, a member who is not an admin, opens the Agents tab. It says that only an admin can change the logins. The Claude row says Connected, with "Own endpoint at llm.acme.example.com" under it, and the line "Members without a login of their own use it." The Codex row says Not connected. The tab has no Connect, Replace, Remove, switch, or model list. Priya reads the value of the switch as the line, because it decides which login her new sessions use. The model list stays with the admins, because only an admin can change the endpoint.',
  relatedDocs: [],
  propSchema: orgSettingsSchema,
  props: { ...acmeSettings, tab: 'agents', viewer: 'member' },
  render: (props, context) => (
    <OrgSettingsScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'every-member',
      title: 'Use for every member, seen by a member',
      description:
        'An admin turned on "Use for every member" under the Claude login. The line under the Claude login of Acme now says "Every new session uses it, also for members with a login of their own." The line tells Priya why the composer names "Acme\'s login".',
      props: { everyMember: 'on' },
    },
    {
      slug: 'endpoints',
      title: 'Org endpoints, seen by a member',
      description:
        'Cal connected Codex on the gateway of Acme, and the save added /v1 to the address, as app/org-settings/agents/endpoint-models/v1-added shows to Cal. Priya opens the Agents tab. Each row says Connected, with "Own endpoint at llm.acme.example.com" and the line "Members without a login of their own use it." under it. Priya sees no note about /v1. The tab also never shows her the warning after a model list read that failed, the model list, or Refresh. The note and the warning each answer a save or a Refresh of an admin, and only the page of that admin shows them.',
      props: { orgModels: 'v1-added' },
    },
  ],
})
