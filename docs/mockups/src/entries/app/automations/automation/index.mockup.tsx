import { defineScreen } from '@mokly/mokly'
import { AutomationScreen } from '../../../../screens/AutomationScreen'
import {
  ownerAutomation,
  automationStateSchema,
} from '../../../../screens/automationState'

export const automation = defineScreen({
  title: 'Automation',
  description:
    "Cal's automation that reviews pull requests, as Cal sees it: the name, the Active switch, the repository, the section of the run workspaces, and By Cal. Then the triggers, PR opened and PR pushed, and the prompt with the Capabilities icon and the model picker inside its box. Under the box, one line names the logins of the runs, one says that runs can use FIGMA_TOKEN and VERCEL_TOKEN with no question, and a hint says that text in a pull request can steer the agent to use these secrets. Delete and Save sit in the header, and the Runs list fills the column at the right. The automation has only pull request triggers, and each such run needs a pull request, so it has no Run now. A phone shows the automation in two tabs, Automation and Runs, with Save at the bottom and Delete at the end of the form.",
  relatedDocs: [],
  propSchema: automationStateSchema,
  props: ownerAutomation,
  render: (props, context) => (
    <AutomationScreen state={props} viewport={context.viewport} />
  ),
})
