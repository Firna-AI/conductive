import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const modelFavouritesGemini = defineScreen({
  title: 'Gemini models',
  description:
    'Cal signed in to Google in Checkout address autocomplete, and this session runs Antigravity on Gemini 4 Neon High. He keeps two Gemini favourites, Gemini 4 Neon High and Gemini 3.8 Flash Low, after Opus 5.5 High, Opus 5.5 Max Fast, and GPT-6.1 Sol High. The menu marks Gemini 4 Neon High. Each favourite of Claude and Codex ends with the external link icon, because it opens a new session with the draft. Gemini 4 Neon has no fast mode, so Effort, with High, is the last row. The picker names the model, Gemini 4 Neon High, with no agent name.',
  rationale:
    'Antigravity decision 3 B, which Cal chose on 8 December 2026: the picker names the Gemini models without the name of the agent, as it names the Claude models and the GPT models of Codex. A Gemini favourite is a full choice, as any other, and a favourite of another agent opens a new session, as decision 51 says for the models of the other agent. Each effort is the thinking level of Antigravity with the same strength, and the menu offers only the levels that Antigravity offers for the model, as for Claude and Codex.',
  relatedDocs: ['docs/mockups/design-model-menu.md'],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    composer: 'picker',
    modelChoice: 'gemini',
    favourites: 'gemini',
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'all-models',
      title: 'All models',
      description:
        'All models is open beside the menu, in three groups: the Claude models, the Codex models, then the Gemini models of Antigravity, Gemini 4 Neon, Gemini 4 Hydrogen, and Gemini 3.8 Flash. It marks Gemini 4 Neon. Each Claude and Codex model ends with the external link icon, because this session runs Antigravity.',
      props: { allModels: 'open' },
    },
    {
      slug: 'claude-session',
      title: 'In a Claude session',
      description:
        'The same favourites in a session that runs Claude on Opus 5.5 High. The menu marks Opus 5.5 High, and GPT-6.1 Sol High and both Gemini favourites end with the external link icon, because each opens a new session.',
      props: { modelChoice: 'workspace' },
    },
  ],
})
