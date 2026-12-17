import { defineScreen } from '@mokly/mokly'
import {
  hexwavePage,
  OperatorOrgScreen,
  operatorOrgSchema,
} from '../../../../../screens/OperatorOrgScreen'

export const operatorOrgSwitch = defineScreen({
  title: 'Switch account',
  description:
    'Switch account in the Provider account box asks first. Hexwave runs on boat, and e2b is the only other configured account, so the question names e2b. It says that the switch builds the cloud computer of Hexwave again on e2b, with the same repositories and install script, that new workspaces start on e2b when that build succeeds and on boat until then, and that existing workspaces stay on boat. The switch build copies the inputs of the current cloud computer, so a saved script that no admin built does not run. A failed build leaves Hexwave on boat, and members see the build on their Cloud computer tab. No build of Hexwave runs, so Switch account starts the switch build at once.',
  relatedDocs: [],
  useCasePaths: ['user-flows/switch-org-account'],
  propSchema: operatorOrgSchema,
  props: { ...hexwavePage, dialog: 'switch' },
  render: (props, context) => (
    <OperatorOrgScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'running-build',
      title: 'Switch while a build runs',
      description:
        '@vex-ops, the admin of Hexwave, started a build 6 minutes ago, and it still runs. The question names that build, and says that the switch build starts when that build ends, because one job runs at a time in each org. End the build of @vex-ops now is off by default. When it is on, that build fails at once, the switch build starts, and an admin can try the ended build again. With the offer off, Switch account leads to the switch that waits.',
      props: { build: 'running', dialog: 'switch' },
    },
    {
      slug: 'three-accounts',
      title: 'Switch with three accounts',
      description:
        'The settings of the Worker have a third account, e2b-us, so the question offers each account other than boat by its ID, with e2b chosen. Its title and its words name the chosen account. The choice wraps onto more lines when many accounts do not fit, as the account choice of Create org does.',
      props: { accounts: 'three', dialog: 'switch' },
    },
    {
      slug: 'suspended',
      title: 'Switch a suspended org',
      description:
        'Hexwave is suspended, and no build runs until Lift. The question says that the switch build starts at Lift, and Switch account leads to the switch that waits for Lift.',
      props: { status: 'suspended', dialog: 'switch' },
    },
  ],
})
