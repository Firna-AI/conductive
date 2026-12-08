import { defineScreen } from '@mokly/mokly'
import { servicesWorkspace } from '../../../../../screens/servicesWorkspace'
import { WorkspaceScreen } from '../../../../../screens/WorkspaceScreen'
import { workspaceStateSchema } from '../../../../../screens/workspaceState'

const resumeFlow = ['user-flows/resume-with-programs']

export const servicesAfterResume = defineScreen({
  title: 'Services after a resume',
  description:
    'The cloud computer stopped after a time without use, and the stop kept its running programs in memory. Opening the workspace resumed it, and each service from before the stop goes on: storybook, web, and worker show Running, with the time of a start before the stop, and their ports. seed keeps the record of its run, which ended before the stop. Show log reads each log with the output from before the stop, and the menu holds Restart and Stop, as before. The Preview tab of port 3000 shows the page of the same run. The variants show the Preview tool while such a stop lasts, and the empty list after a resume that follows a stop that ended every program.',
  rationale:
    'Cal chose instabox decision 3 C on 4 December 2026, a stop that keeps memory on each cloud computer that can keep it, and instabox decision 6 A on 7 December 2026: only the idle stop and the backstop of the provider keep memory. Nothing ends the process of a service in such a stop, so it keeps its run, its log, and its record, and the rows need no new words. A run that went on keeps the values of its own start, from instabox decision 7 G, and a Restart of the service gives it the values of now.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...servicesWorkspace, services: 'kept', lastStop: 'memory' },
  useCasePaths: resumeFlow,
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'stopped',
      title: 'Stopped with its programs',
      description:
        'While the cloud computer is stopped, the Preview tool shows its state, as each tool does: "Sandbox stopped" and "Your files, chat, and running programs are saved." The chat bar says the same, with Resume, and a phone adds Resume to the tool. The services wait in memory, so the list shows again after the resume.',
      rationale:
        'The tool keeps the rule of every tool while the cloud computer does not run, so it shows no list of services that it cannot read or control. The words of the stop say that the running programs come back, and the services are such programs.',
      props: { sandbox: 'stopped', tab: 'session' },
      useCasePaths: resumeFlow,
    },
    {
      slug: 'cold',
      title: 'After a cold resume',
      description:
        'The last stop ended every program: the stop of a cloud computer that cannot keep its memory, Archive, a suspension, an org deletion, or Restart in the header state menu. The cloud computer starts with no services, as before, and the line under Services asks the user to have the agent start a server as a service. The servers that run, such as those of the startup script, show under Servers.',
      rationale:
        'Instabox decision 6 A keeps the stops of Archive, a suspension, and an org deletion cold, and instabox decision 10 A makes Restart in the header state menu a restart that ends every program. A computer that cannot keep its memory stops cold at each stop. So a resume can still start with no services, and the list keeps the empty state of app/tools/services/unavailable.',
      props: { services: 'empty', lastStop: 'cold' },
      useCasePaths: ['user-flows/restart-the-computer'],
    },
  ],
})
