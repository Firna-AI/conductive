import { defineComponent } from '@mokly/mokly'
import type { SkillsViewer } from '../../../../../../src/ui/components/settings/skillsCopy'
import {
  RulesFileField,
  RulesFileNotice,
} from '../../../../../../src/ui/components/settings/SkillsRulesFile'
import {
  type RulesFileCause,
  skillsRulesFileCopy,
} from '../../../../../../src/ui/components/settings/skillsRulesFileCopy'
import {
  misspelledRulesFile,
  skillsRulesFile,
} from '../../../fixtures/computer'
import { actionButton } from '../common/actions.mockup'

/**
 * The Rules file field of an admin under the Repository field of the
 * Skills section, registered with Mokly. The app draws the same part, so
 * its file stays plain, and the section supplies Use this file in the
 * `use` slot.
 */
export const rulesFileField = defineComponent({
  slug: 'rules-file-field',
  title: 'Rules file field',
  description:
    'The Rules file field of an admin, under the Repository field of the Skills section. It takes a path in the skills repository. Its hint says that agents in every workspace follow the file, and that changes apply at the next start or resume of each cloud computer. While it is empty, a line under it names a global/AGENTS.md that the lookup found, with Use this file, which fills the field. Its own page shows the saved global/AGENTS.md.',
  relatedDocs: ['docs/protocol/org-skills-rules-file.md'],
  propSchema: {
    type: 'object',
    additionalProperties: false,
    required: ['value', 'cleared'],
    properties: {
      /** The text of the field: the saved path, or the text of the draft. */
      value: { type: 'string' },
      /** A change of the repository cleared the saved path. */
      cleared: { type: 'boolean' },
      /** A file that the lookup found, which the empty field suggests. */
      suggestion: { type: 'string' },
    },
  } as const,
  slots: ['use'],
  props: { value: skillsRulesFile, cleared: false },
  render: (props) => (
    <RulesFileField
      cleared={props.cleared}
      suggestion={props.suggestion}
      use={props.use}
      value={props.value}
    />
  ),
  variants: [
    {
      slug: 'suggestion',
      title: 'Suggested file',
      description:
        'An empty field while the lookup found global/AGENTS.md in the saved repository: the line under the hint names the file, and Use this file fills the field.',
      props: { value: '', suggestion: skillsRulesFile },
      slots: {
        use: (
          <actionButton.Component
            accessibilityLabel={skillsRulesFileCopy.use.spoken(skillsRulesFile)}
          >
            {skillsRulesFileCopy.use.label}
          </actionButton.Component>
        ),
      },
    },
    {
      slug: 'cleared',
      title: 'Cleared by another repository',
      description:
        'The Repository field names another repository than the saved one, so the field is empty, and its hint first says that a new repository starts without a rules file.',
      props: { value: '', cleared: true },
    },
  ],
})

/** The causes of a notice of a saved path, as `RulesFileCause` lists them. */
const rulesFileCauses = [
  'missing',
  'large',
] as const satisfies readonly RulesFileCause[]

/** The viewers of the section, as `SkillsViewer` lists them. */
const skillsViewers = [
  'admin',
  'member',
  'suspended',
] as const satisfies readonly SkillsViewer[]

/**
 * The notice of a saved rules file among the results of the lookup,
 * registered with Mokly.
 */
export const rulesFileNotice = defineComponent({
  slug: 'rules-file-notice',
  title: 'Rules file notice',
  description:
    'The notice of a saved rules file, among the results of the lookup of the Skills section: a path that the file tree does not hold, so agents get no rules from it, or a file over 32 KB, which agents still follow. The first says what the viewer can do. Its own page shows the notice of a missing file for an admin.',
  relatedDocs: ['docs/protocol/org-skills-list.md'],
  propSchema: {
    type: 'object',
    additionalProperties: false,
    required: ['cause', 'path', 'viewer'],
    properties: {
      cause: { enum: rulesFileCauses },
      /** The saved path, which the title names. */
      path: { type: 'string' },
      viewer: { enum: skillsViewers },
    },
  } as const,
  props: { cause: 'missing', path: misspelledRulesFile, viewer: 'admin' },
  render: (props) => (
    <RulesFileNotice
      cause={props.cause}
      path={props.path}
      viewer={props.viewer}
    />
  ),
  variants: [
    {
      slug: 'member',
      title: 'Missing file, seen by a member',
      description:
        'The notice of a missing file for a member who is not an admin: it says that an admin can check the path.',
      props: { viewer: 'member' },
    },
    {
      slug: 'suspended',
      title: 'Missing file in a suspended org',
      description:
        'The notice of a missing file in a suspended org: it names no action, because nobody can change the org.',
      props: { viewer: 'suspended' },
    },
    {
      slug: 'large',
      title: 'File over 32 KB',
      description:
        'A saved file over 32 KB: agents still follow all of it, and the notice says that it takes up context in every session. It reads the same for each viewer.',
      props: { cause: 'large', path: skillsRulesFile },
    },
  ],
})
