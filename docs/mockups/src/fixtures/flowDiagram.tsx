/**
 * The SVG drawing of the mockups: the steps of the checkout of Checkout
 * address autocomplete, which an agent drew as `public/checkout-flow.svg`.
 * The app draws the bytes of an SVG file from a `data:` address. Mokly
 * takes no `data:` address, so the mockups draw the same shapes as JSX,
 * and `flowDiagramSource` gives the text of the file for its Source view.
 */

/** The size of the drawing in CSS px, as its `width` and `height` give it. */
export const flowDiagramSize = { width: 640, height: 200 } as const

/** The steps of the checkout, from left to right. */
const steps = ['Cart', 'Address', 'Payment', 'Done'] as const

/** The left edge of the box of the step at `index`. */
const boxX = (index: number) => 24 + index * 156

/** The text of the SVG file, as the Source view shows it. */
export const flowDiagramSource = [
  '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="200" viewBox="0 0 640 200">',
  '  <rect width="640" height="200" fill="#ffffff"/>',
  '  <text x="320" y="40" font-size="18" font-weight="600" text-anchor="middle">Checkout flow</text>',
  ...steps.map((step, index) =>
    [
      `  <rect x="${boxX(index)}" y="80" width="124" height="56" rx="10" fill="${step === 'Address' ? '#dbeafe' : '#f3f4f6'}" stroke="${step === 'Address' ? '#2563eb' : '#9ca3af'}"/>`,
      `  <text x="${boxX(index) + 62}" y="114" font-size="15" text-anchor="middle">${step}</text>`,
    ].join('\n'),
  ),
  ...steps
    .slice(1)
    .map(
      (_, index) =>
        `  <path d="M${boxX(index) + 124} 108 h32" stroke="#6b7280" stroke-width="2"/>`,
    ),
  '  <text x="320" y="172" font-size="13" fill="#6b7280" text-anchor="middle">Address suggestions open under the postcode field</text>',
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
      viewBox="0 0 640 200"
    >
      <rect fill="#ffffff" height="200" width="640" />
      <text fontSize="18" fontWeight="600" textAnchor="middle" x="320" y="40">
        Checkout flow
      </text>
      {steps.map((step, index) => (
        <g key={step}>
          <rect
            fill={step === 'Address' ? '#dbeafe' : '#f3f4f6'}
            height="56"
            rx="10"
            stroke={step === 'Address' ? '#2563eb' : '#9ca3af'}
            width="124"
            x={boxX(index)}
            y="80"
          />
          <text fontSize="15" textAnchor="middle" x={boxX(index) + 62} y="114">
            {step}
          </text>
        </g>
      ))}
      {steps.slice(1).map((step, index) => (
        <path
          d={`M${boxX(index) + 124} 108 h32`}
          key={step}
          stroke="#6b7280"
          strokeWidth="2"
        />
      ))}
      <text fill="#6b7280" fontSize="13" textAnchor="middle" x="320" y="172">
        Address suggestions open under the postcode field
      </text>
    </svg>
  )
}
