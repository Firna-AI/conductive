import { defineScreen } from '@mokly/mokly'
import { MenuPlacementScreen } from '../../../../screens/MenuPlacementScreen'

const schema = {
  type: 'object',
  additionalProperties: false,
  required: ['menu'],
  properties: {
    /** The open menu: Model and effort, Session history, or More ways to allow. */
    menu: { enum: ['model', 'history', 'allow'] },
  },
} as const

export const chatMenuPlacement = defineScreen({
  title: 'Menu placement',
  description:
    'Four commands wait in the region above the composer. The region scrolls, and it fades where it cuts a request. The model menu is open, with the favourites first, as app/model-favourites gives. It shows whole above its picker, over the region and the chat, from the start of the picker. Every menu beside its button opens on one surface above every box of the page, so no box that clips or scrolls cuts it. On a phone the menu opens in the same place.',
  relatedDocs: [],
  propSchema: schema,
  props: { menu: 'model' },
  render: (props, context) => (
    <MenuPlacementScreen menu={props.menu} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'history',
      title: 'Session history',
      description:
        'The tab row is full. It scrolls sideways, and a fade marks its start, where it cuts tabs. The session history is open. It shows whole below the clock, over the chat, to the end of the clock. On a phone the history is a sheet, as app/sessions/history shows.',
      props: { menu: 'history' },
    },
    {
      slug: 'allow',
      title: 'More ways to allow',
      description:
        'In the Mac app, the four commands wait in the region above the composer, which scrolls and fades. The arrow beside Allow of the first request is open. Its menu shows whole above the actions, outside the region, over the chat, to the end of the arrow. The Mac app has no phone layout, so a phone view shows the same screen, smaller.',
      props: { menu: 'allow' },
    },
  ],
})
