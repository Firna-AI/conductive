import { defineScreen } from '@mokly/mokly'
import { MacAppScreen } from '../../../screens/MacAppScreen'
import { macAppSchema } from '../../../screens/macAppState'

export const macWaitlist = defineScreen({
  title: 'Waitlist',
  description:
    'The waitlist of app/sign-in/waitlist in a window of the Mac app, for Sam, who has no app access yet. The page has no top bar of its own, so its header is the top bar of the window: the red, yellow, and green window buttons sit at its left, and a smaller lockup follows them. The header is as high as the other top bars, and it moves the window. A phone view shows the same screen, smaller, because the app is for a Mac only.',
  relatedDocs: [],
  propSchema: macAppSchema,
  props: {
    window: 'window',
    page: 'waitlist',
    command: 'none',
    change: 'none',
    palette: 'closed',
    keyChange: 'none',
    shortcutSearch: 'none',
    shortcuts: 'default',
  },
  render: (props) => <MacAppScreen state={props} />,
  variants: [
    {
      slug: 'full-screen',
      title: 'Full screen',
      description:
        'The waitlist in full screen. macOS hides the window buttons, so the header gives their space back, and the lockup moves to the left edge.',
      props: { window: 'full-screen' },
    },
  ],
})
