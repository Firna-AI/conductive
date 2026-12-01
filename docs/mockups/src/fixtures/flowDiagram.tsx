/**
 * The SVG drawing of the mockups: the steps of the checkout of Checkout
 * address autocomplete, which an agent drew as `public/checkout-flow.svg`.
 * The app draws the bytes of an SVG file from a `data:` address. Mokly
 * takes no `data:` address, so the mockups draw the same shapes as JSX,
 * and `flowDiagramSource` gives the text of the file for its Source view.
 */

/** The size of the drawing in CSS px, as its `width` and `height` give it. */
export const flowDiagramSize = { width: 340, height: 120 } as const

/** The steps of the checkout, from left to right. */
const steps = ['Cart', 'Address', 'Payment', 'Done'] as const

/** The left edge of the box of the step at `index`. */
const boxX = (index: number) => 10 + index * 84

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

/** The picture of the SVG file, drawn as the browser draws its bytes. */
export function FlowDiagram(props: { label: string }) {
  const font = "-apple-system, 'SF Pro Text', Inter, sans-serif"
  return (
    <svg
      aria-label={props.label}
      fontFamily={font}
      role="img"
      viewBox="0 0 340 120"
    >
      <rect fill="#ffffff" height="120" width="340" />
      <text fontSize="15" fontWeight="600" textAnchor="middle" x="170" y="26">
        Checkout flow
      </text>
      {steps.map((step, index) => (
        <g key={step}>
          <rect
            fill={step === 'Address' ? '#dbeafe' : '#f3f4f6'}
            height="40"
            rx="8"
            stroke={step === 'Address' ? '#2563eb' : '#9ca3af'}
            width="70"
            x={boxX(index)}
            y="44"
          />
          <text fontSize="13" textAnchor="middle" x={boxX(index) + 35} y="69">
            {step}
          </text>
        </g>
      ))}
      {steps.slice(1).map((step, index) => (
        <path
          d={`M${boxX(index) + 70} 64 h14`}
          key={step}
          stroke="#6b7280"
          strokeWidth="2"
        />
      ))}
      <text fill="#6b7280" fontSize="11" textAnchor="middle" x="170" y="106">
        Suggestions open under the postcode field
      </text>
    </svg>
  )
}
