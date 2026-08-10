// The API serialises money as a decimal string ("25.50") so no precision is lost
// in transit. Domain models hold a plain number for Intl formatting — parse once,
// at the wire → domain boundary, never in a component.
export function toAmount(value: string | null | undefined): number | undefined {
  if (value == null) return undefined

  const amount = Number(value)
  if (!Number.isFinite(amount)) {
    throw new Error(`toAmount: expected a decimal string, got "${value}"`)
  }
  return amount
}
