import { defineScreen } from '@mokly/mokly'
import { openCodeChoice } from '../../../../fixtures/modelLists'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const chatOpenCode = defineScreen({
  title: 'An OpenCode session',
  description: `The session Address autocomplete runs OpenCode on ${openCodeChoice.model}. Its tab looks as each session tab does. The picker shows the model ID and Default, the one effort of a model that the operator does not list, and Cal opened it. Each favourite shows the mark of its agent, CL or CX, and ends with the external link icon, because a favourite of another agent opens a new session. Then come All models, and Effort with Default in the muted colour. The model offers no fast mode, so the menu has no Fast switch.`,
  rationale:
    'OpenCode decision 4 F, which the user proposed and chose on 15 December 2026: an OpenCode picker offers the models of the model list of the login. The operator lists no OpenCode model, so each one shows its model ID, and runs at its default effort, which shows as Default and never as None, because None means thinking off. From the design calls of the OpenCode plan, fast mode stays off for OpenCode models, and OpenCode gets its own mark, OC, with no brand logo. The favourites stay in the top menu with the marks of their agents (OpenCode decision 9 D). A session keeps its agent, so a pick of a model of another agent opens a new session with the draft (decision 51).',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, composer: 'picker', modelChoice: 'opencode' },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'all-models',
      title: 'OpenCode models of the session',
      description: `All models with OpenCode open, in the OpenCode session. The submenu starts with the search, and it marks ${openCodeChoice.model}, the current model. No OpenCode model ends with the external link icon, because each one runs in this session. A phone shows the models in place of the menu, with Back at its top and the name OpenCode under it.`,
      rationale:
        'OpenCode decision 9 D: the path to a model is All models, then the agent, then the model. The submenu of the agent of the session holds the models that a pick changes in place, so the session keeps its agent.',
      props: { allModels: 'opencode' },
    },
    {
      slug: 'claude',
      title: 'Claude models in an OpenCode session',
      description:
        'All models with Claude open, in the OpenCode session. Each Claude model ends with the external link icon, because a pick of it opens a new session with the draft. No model is marked, because the current model is an OpenCode model.',
      rationale:
        'Decision 51 holds for each agent: a session keeps its agent, so a model of another agent opens a new session. With three agents, the icon marks the models of each agent that the session does not run.',
      props: { allModels: 'claude' },
    },
  ],
})
