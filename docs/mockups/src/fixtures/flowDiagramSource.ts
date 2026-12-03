/**
 * The text of the SVG drawing of the mockups, `public/checkout-flow.svg`,
 * with its size and its line count. `flowDiagram.tsx` draws the same
 * shapes as JSX. This file has no JSX, so the fixtures of chat answers can
 * read the line count.
 */

/** The size of the drawing in CSS px, as its `width` and `height` give it. */
export const flowDiagramSize = { width: 340, height: 120 } as const

/** The steps of the checkout, from left to right. */
export const steps = ['Cart', 'Address', 'Payment', 'Done'] as const

/** The left edge of the box of the step at `index`. */
export const boxX = (index: number) => 10 + index * 84

/** The text of the SVG file, as the Source view shows it. */
export const flowDiagramSource = [
  '<svg xmlns="http://www.w3.org/2000/svg" width="340" height="120" viewBox="0 0 340 120">',
  '  <rect width="340" height="120" fill="#ffffff"/>',
  '  <text x="170" y="26" font-size="15" font-weight="600" text-anchor="middle">Checkout flow</text>',
  ...steps.map((step, index) =>
    [
      `  <rect x="${boxX(index)}" y="44" width="70" height="40" rx="8" fill="${step === 'Address' ? '#dbeafe' : '#f3f4f6'}" stroke="${step === 'Address' ? '#2563eb' : '#9ca3af'}"/>`,
      `  <text x="${boxX(index) + 35}" y="69" font-size="13" text-anchor="middle">${step}</text>`,
    ].join('\n'),
  ),
  ...steps
    .slice(1)
    .map(
      (_, index) =>
        `  <path d="M${boxX(index) + 70} 64 h14" stroke="#6b7280" stroke-width="2"/>`,
    ),
  '  <text x="170" y="106" font-size="11" fill="#6b7280" text-anchor="middle">Suggestions open under the postcode field</text>',
  '</svg>',
].join('\n')

/** The number of lines of the SVG file, which its tab and its diff count. */
export const flowDiagramLines = flowDiagramSource.split('\n').length
