import { defineUseCase } from '@mokly/mokly'

export const resumeWithPrograms = defineUseCase({
  title: 'Resume a workspace with its programs',
  description:
    'The idle stop kept the running programs of the cloud computer in memory. The user comes back, and the services go on where they were.',
  relatedDocs: [],
  steps: [
    {
      screenPath: 'app/shell/stopped/memory',
      title: 'See the stop',
      description:
        'The bar says that the files, the chat, and the running programs are saved, and offers Resume.',
    },
    {
      screenPath: 'app/tools/services/resume/stopped',
      title: 'Look at the Preview tool',
      description:
        'The tool shows the state of the cloud computer with the same words, and no list of services.',
    },
    {
      screenPath: 'app/shell/starting/memory',
      title: 'Resume',
      description:
        'The steps say that the files and the programs come back as the user left them, and that the startup script keeps running.',
    },
    {
      screenPath: 'app/tools/services/resume',
      title: 'Keep working',
      description:
        'storybook, web, and worker still run, with their logs, and seed keeps its record. The Preview tab of port 3000 shows the same run.',
    },
  ],
})
