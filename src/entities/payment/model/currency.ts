import type { Balance } from './types'

// A student pays in the currency their lessons cost: the currency of their
// latest charge. Without charges yet, the account currency applies.
export function suggestCurrency(
  balances: readonly Balance[],
  tutorStudentId: string,
  fallback: string,
): string {
  let latest: Balance | undefined
  for (const row of balances) {
    if (row.tutorStudentId !== tutorStudentId || !row.lastChargedOn) continue
    if (!latest?.lastChargedOn || row.lastChargedOn > latest.lastChargedOn) latest = row
  }
  return latest?.currency ?? fallback
}

export function isChargedIn(
  balances: readonly Balance[],
  tutorStudentId: string,
  currency: string,
): boolean {
  return balances.some(
    (row) => row.tutorStudentId === tutorStudentId && row.currency === currency && row.charged > 0,
  )
}

export function hasCharges(balances: readonly Balance[], tutorStudentId: string): boolean {
  return balances.some((row) => row.tutorStudentId === tutorStudentId && row.charged > 0)
}
