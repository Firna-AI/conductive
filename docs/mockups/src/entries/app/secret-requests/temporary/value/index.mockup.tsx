import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../../screens/workspaceState'

export const temporaryValue = defineScreen({
  title: 'A value',
  description:
    'Cal typed a value of MAPBOX_TOKEN, which shows as dots, and kept 15 minutes. The line under the choices says that this session can use it for 15 minutes. On a computer the card holds them, and Allow is on. On a phone, Give a value opened the sheet: the field named MAPBOX_TOKEN, the choice and its line, and Allow across the sheet. Deny stays on the card under the sheet.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    conversation: 'secret-temporary-value',
    overlay: 'value-sheet',
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'workspace',
      title: 'For this workspace',
      description:
        'Cal chose This workspace. The line says that each session of this workspace can use the value until the workspace is archived.',
      props: { conversation: 'secret-temporary-workspace' },
    },
    {
      slug: 'saved',
      title: 'Save as secret',
      description:
        'Cal chose Save as secret. The line says that Allow adds MAPBOX_TOKEN to the secrets of Acme, with the reason of the agent as its description, and that this session can use it. Cal becomes the creator of the secret. Save does not make the secret available to all agents, because only admins set that mark.',
      props: { conversation: 'secret-temporary-saved' },
    },
    {
      slug: 'invalid-name',
      title: 'A requested name with spaces',
      description:
        'The agent asks for Google Places key, a name with spaces that Acme does not have. Cal typed a value and kept 15 minutes, so Allow is on. Save as secret is off, and a line under the choices says that Save as secret needs a name with only letters, digits, and underscores. This workspace stays on, because it creates no secret. On a phone, the sheet that Give a value opened shows the same choices and line.',
      props: { conversation: 'secret-invalid-name' },
    },
    {
      slug: 'mixed-invalid-name',
      title: 'A mixed request with a name with spaces',
      description:
        'The agent compares Mapbox and Google Places on addresses from production, so it names PROD_DATABASE_URL, a secret of Acme, and MAPBOX_TOKEN and Google Places key, which Acme does not have. Cal typed both values and chose This workspace. Save as secret is off for the whole answer, because one choice covers every value. The line under the choices says that Save as secret needs each name to use only letters, digits, and underscores. The line about PROD_DATABASE_URL follows. On a phone, the sheet holds both fields, the choices, the lines, and Allow.',
      props: { conversation: 'secret-mixed-invalid-name' },
    },
  ],
})
