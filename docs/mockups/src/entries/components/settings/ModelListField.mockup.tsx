import { defineComponent } from '@mokly/mokly'
import { ModelListField } from '../../../components/settings/ModelListField'
import {
  loginAgentSchema,
  loginOwnerSchema,
  modelListEntrySchema,
} from './loginSchemas'

/** The model list field of an own endpoint form, registered with Mokly. */
export const modelListField = defineComponent({
  slug: 'model-list-field',
  title: 'Model list field',
  description:
    'The model list field of an own endpoint form, for each agent: the model IDs that the pickers on the login offer, as chips, and a text field that searches the model list of the endpoint and takes a typed model ID. The menu under the field shows each model of the list, with the label of the operator after a model that it lists, and the chosen models marked. A typed ID that the list lacks gets a row that adds it, with a note. With no model, the hint says that the pickers offer each model that the endpoint lists. After a read of the list that failed, a warning takes the place of the hint. Its own page shows the empty field of Claude.',
  relatedDocs: ['docs/mockups/own-endpoint-logins.md'],
  propSchema: {
    type: 'object',
    additionalProperties: false,
    required: ['agent', 'entry'],
    properties: {
      agent: loginAgentSchema,
      entry: modelListEntrySchema,
      /** Whose pickers the hint names: those of a member, or of the org login. */
      owner: loginOwnerSchema,
    },
  } as const,
  props: { agent: 'claude', entry: 'empty' },
  render: (props) => (
    <ModelListField
      agent={props.agent}
      entry={props.entry}
      owner={props.owner}
    />
  ),
  variants: [
    {
      slug: 'suggestions',
      title: 'Suggestions',
      description:
        'The field has the focus, and the menu under it offers the models of the Claude list of the proxy: claude-opus-5-5 with Opus 5.5, claude-sonnet-5-5 with Sonnet 5.5, and claude-haiku-5-5 with no label, because the operator does not list it. The two chosen models are marked.',
      props: { entry: 'suggestions' },
    },
    {
      slug: 'typed',
      title: 'Typed model ID',
      description:
        'A typed model ID that the list lacks: the menu offers one row that adds it, and a note says to add it if the endpoint serves it.',
      props: { entry: 'typed' },
    },
    {
      slug: 'read-failed',
      title: 'List not read',
      description:
        'The form could not read the model list of the endpoint, so the field suggests no models, and a warning takes the place of the hint. The owner typed each model ID.',
      props: { entry: 'read-failed' },
    },
    {
      slug: 'org',
      title: 'Codex on an org login',
      description:
        'The field of a Codex org login, for an admin: the suggestions of the Codex list of the gateway, and a hint that names the pickers on the login.',
      props: { agent: 'codex', entry: 'suggestions', owner: 'org' },
    },
  ],
})
