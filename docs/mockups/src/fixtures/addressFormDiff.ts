import type { DiffHunk, ShownLines } from '../components/files/diffGaps'

/**
 * The whole new text of `AddressForm.tsx`, which the diff reply holds as
 * `newContent`. The hidden lines of the diff come from it.
 */
export const addressFormSource = `'use client'

import { useState, type FormEvent } from 'react'
import { Button } from '@/components/Button'
import { Field } from '@/components/Field'
import { Select } from '@/components/Select'
import { countries } from '@/data/countries'
import type { Address } from '@/lib/address'
import { trackEvent } from '@/lib/analytics'
import { formatPostcode } from '@/lib/postcode'
import { Suggestions } from './Suggestions'
import { useAddressAutocomplete } from './useAddressAutocomplete'

type AddressFormProps = {
  initial?: Partial<Address>
  onSubmit: (address: Address) => void
}

const emptyAddress: Address = {
  line1: '',
  line2: '',
  city: '',
  postcode: '',
  country: 'GB',
}

export function AddressForm({ initial, onSubmit }: AddressFormProps) {
  const start = { ...emptyAddress, ...initial }
  const [line1, setLine1] = useState(start.line1)
  const [line2, setLine2] = useState(start.line2)
  const [city, setCity] = useState(start.city)
  const [postcode, setPostcode] = useState(start.postcode)
  const [country, setCountry] = useState(start.country)
  const [error, setError] = useState<string | null>(null)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!line1 || !city || !postcode) {
      setError('Fill in the address, the city, and the postcode.')
      return
    }
    setError(null)
    trackEvent('address_saved', { country })
    onSubmit({ line1, line2, city, postcode: formatPostcode(postcode), country })
  }

  const { suggestions, loading } = useAddressAutocomplete(line1)

  return (
    <form onSubmit={submit}>
      <Field
        label="Address"
        value={line1}
        onChange={setLine1}
        autoComplete="off"
        busy={loading}
      />
      <Suggestions items={suggestions} onPick={setLine1} />
      <Field label="Address line 2" value={line2} onChange={setLine2} />
      <Field label="City" value={city} onChange={setCity} />
      <Field label="Postcode" value={postcode} onChange={setPostcode} />
      <Select
        label="Country"
        options={countries}
        value={country}
        onChange={setCountry}
      />
      {error ? <p role="alert">{error}</p> : null}
      <Button type="submit">Save address</Button>
    </form>
  )
}

export function AddressSummary({ address }: { address: Address }) {
  return (
    <p>
      {address.line1}
      {address.line2 ? \`, \${address.line2}\` : ''}
      {\`, \${address.city} \${address.postcode}\`}
    </p>
  )
}
`

/**
 * The two hunks of the change to `AddressForm.tsx`, as Git writes them
 * with three lines of context. Seven lines hide above the first hunk, 28
 * between the hunks, and 21 below the last hunk.
 */
export const addressFormDiff: readonly DiffHunk[] = [
  {
    start: { old: 8, new: 8 },
    lines: [
      {
        kind: 'hunk',
        text: "@@ -8,7 +8,8 @@ import { countries } from '@/data/countries'",
      },
      { kind: 'context', text: "import type { Address } from '@/lib/address'" },
      { kind: 'context', text: "import { trackEvent } from '@/lib/analytics'" },
      {
        kind: 'context',
        text: "import { formatPostcode } from '@/lib/postcode'",
      },
      {
        kind: 'removed',
        text: "import { PostcodeLookup } from './PostcodeLookup'",
      },
      { kind: 'added', text: "import { Suggestions } from './Suggestions'" },
      {
        kind: 'added',
        text: "import { useAddressAutocomplete } from './useAddressAutocomplete'",
      },
      { kind: 'context', text: '' },
      { kind: 'context', text: 'type AddressFormProps = {' },
      { kind: 'context', text: '  initial?: Partial<Address>' },
    ],
  },
  {
    start: { old: 43, new: 44 },
    lines: [
      {
        kind: 'hunk',
        text: '@@ -43,10 +44,18 @@ export function AddressForm({ initial, onSubmit }: AddressFormProps) {',
      },
      {
        kind: 'context',
        text: '    onSubmit({ line1, line2, city, postcode: formatPostcode(postcode), country })',
      },
      { kind: 'context', text: '  }' },
      { kind: 'context', text: '' },
      {
        kind: 'added',
        text: '  const { suggestions, loading } = useAddressAutocomplete(line1)',
      },
      { kind: 'added', text: '' },
      { kind: 'context', text: '  return (' },
      { kind: 'context', text: '    <form onSubmit={submit}>' },
      { kind: 'removed', text: '      <PostcodeLookup onFound={setLine1} />' },
      {
        kind: 'removed',
        text: '      <Field label="Address" value={line1} onChange={setLine1} />',
      },
      { kind: 'added', text: '      <Field' },
      { kind: 'added', text: '        label="Address"' },
      { kind: 'added', text: '        value={line1}' },
      { kind: 'added', text: '        onChange={setLine1}' },
      { kind: 'added', text: '        autoComplete="off"' },
      { kind: 'added', text: '        busy={loading}' },
      { kind: 'added', text: '      />' },
      {
        kind: 'added',
        text: '      <Suggestions items={suggestions} onPick={setLine1} />',
      },
      {
        kind: 'context',
        text: '      <Field label="Address line 2" value={line2} onChange={setLine2} />',
      },
      {
        kind: 'context',
        text: '      <Field label="City" value={city} onChange={setCity} />',
      },
      {
        kind: 'context',
        text: '      <Field label="Postcode" value={postcode} onChange={setPostcode} />',
      },
    ],
  },
]

/**
 * The diff after one press on "Show 20 more lines up" in the gap between
 * the hunks: the 20 lines over the second hunk show, and 8 lines still
 * hide under the first hunk.
 */
export const addressFormSomeLines: readonly ShownLines[] = [{ gap: 1, up: 20 }]
