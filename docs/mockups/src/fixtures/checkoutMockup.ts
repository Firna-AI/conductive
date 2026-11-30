import type { DiffHunkStart, DiffLine } from './fileContents'
import type { ChangedFile } from './files'
import { launchAt } from './reportFile'

/**
 * The mockup of the checkout that the repository keeps as a web page. The
 * branch of Checkout address autocomplete changed it: the hint under the
 * address field gave way to the list of suggestions, with their styles.
 * `CheckoutMockupPage` draws the page of the branch as a browser shows it,
 * and `checkoutMockupDiff` is the change of the file.
 */
export const checkoutMockup = {
  path: 'docs/mockups/checkout.html',
  title: 'Checkout',
  step: 'Step 1 of 3 · Shipping address',
  name: { label: 'Full name', value: 'Ana Costa' },
  address: { label: 'Address', value: '12 Rua das Fl' },
  postcode: { label: 'Postcode' },
  suggestions: [
    '12 Rua das Flores, Lisboa',
    '12 Rua das Flores, Porto',
    '12 Rua das Flores, Braga',
  ],
  button: 'Continue to payment',
} as const

const { name, address, postcode } = checkoutMockup

/** A context line of the diff, the same in the old and the new file. */
function same(text: string): DiffLine {
  return { kind: 'context', text }
}

/**
 * The two hunks of the change to the mockup: the styles of the list, in
 * place of the style of the hint, and the list of suggestions under the
 * field that has the focus, in place of the hint.
 */
export const checkoutMockupDiff: readonly {
  start: DiffHunkStart
  lines: readonly DiffLine[]
}[] = [
  {
    start: { old: 9, new: 9 },
    lines: [
      { kind: 'hunk', text: '@@ -9,7 +9,10 @@' },
      same('    label { display: block; margin-top: 16px; color: #6b7280; }'),
      same(
        '    .field { height: 44px; border: 1px solid #d1d5db; border-radius: 10px; }',
      ),
      same(
        '    button { margin-top: 24px; background: #111827; color: #fff; }',
      ),
      {
        kind: 'removed',
        text: '    .hint { margin: 4px 0 0; color: #6b7280; }',
      },
      {
        kind: 'added',
        text: '    .field.focused { border: 2px solid #2563eb; }',
      },
      {
        kind: 'added',
        text: '    .suggestions { padding: 4px 0; list-style: none; }',
      },
      { kind: 'added', text: '    .suggestions li { padding: 8px 14px; }' },
      {
        kind: 'added',
        text: '    .suggestions .current { background: #eff6ff; }',
      },
      same('  </style>'),
      same('</head>'),
      same('<body>'),
    ],
  },
  {
    start: { old: 17, new: 20 },
    lines: [
      { kind: 'hunk', text: '@@ -17,8 +20,12 @@' },
      same(`  <p class="step">${checkoutMockup.step}</p>`),
      same('  <div class="card">'),
      same(
        `    <label>${name.label} <div class="field">${name.value}</div></label>`,
      ),
      {
        kind: 'removed',
        text: `    <label>${address.label} <div class="field"></div></label>`,
      },
      {
        kind: 'removed',
        text: '    <p class="hint">Type the full address.</p>',
      },
      {
        kind: 'added',
        text: `    <label>${address.label} <div class="field focused">${address.value}</div></label>`,
      },
      { kind: 'added', text: '    <ul class="suggestions">' },
      ...checkoutMockup.suggestions.map((suggestion, index): DiffLine => ({
        kind: 'added',
        text: `      <li${index === 0 ? ' class="current"' : ''}>${suggestion}</li>`,
      })),
      { kind: 'added', text: '    </ul>' },
      same(`    <label>${postcode.label} <div class="field"></div></label>`),
      same(`    <button>${checkoutMockup.button}</button>`),
      same('  </div>'),
    ],
  },
]

/** The number of the lines of the diff of this kind. */
function count(kind: 'added' | 'removed'): number {
  return checkoutMockupDiff
    .flatMap((hunk) => hunk.lines)
    .filter((line) => line.kind === kind).length
}

/**
 * The change of the mockup as Changes lists it, with the lines of its
 * diff. Only the pages of the branch of `src/mockupBranch.ts` list it.
 */
export const checkoutMockupChange: ChangedFile = {
  path: checkoutMockup.path,
  change: 'modified',
  added: count('added'),
  removed: count('removed'),
}

/**
 * The launch address of the mockup in the files preview of the workspace,
 * which Open opens in a new tab.
 */
export const checkoutMockupUrl = launchAt('preview-files', checkoutMockup.path)
