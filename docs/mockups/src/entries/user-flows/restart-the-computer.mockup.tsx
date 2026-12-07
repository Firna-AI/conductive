import { defineUseCase } from '@mokly/mokly'

export const restartTheComputer = defineUseCase({
  title: 'Restart the cloud computer',
  description:
    'The user wants a fresh cloud computer, with no program from before. Every program ends, and the files stay.',
  relatedDocs: [],
  steps: [
    {
      screenPath: 'app/restart',
      title: 'Open the menu of the header state',
      description:
        'Ready opens Restart and Restart computer, each with a note that says what it does.',
    },
    {
      screenPath: 'app/restart/computer',
      title: 'Choose Restart computer',
      description:
        'A question says that every program, service, and terminal command ends, with any agent turn, for everyone in the workspace, and that the files and the chat stay.',
    },
    {
      screenPath: 'app/restart/computer/starting',
      title: 'The computer starts fresh',
      description:
        'The header shows Starting. The steps say that every program ends, that the computer starts fresh with the files, and that the startup script runs again.',
    },
    {
      screenPath: 'app/tools/services/resume/cold',
      title: 'Start the services again',
      description:
        'The list of services is empty. The user asks the agent to start the servers that they need as services.',
    },
  ],
})
