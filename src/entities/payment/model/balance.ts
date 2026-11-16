import type { Balance } from './types'

export type BalanceStatus = 'debt' | 'prepaid' | 'settled'

// One student, every currency they have a balance in. Currencies never add up,
// so the rows stay separate; the student is in debt if any of them is negative.
export interface StudentBalance {
  tutorStudentId: string
  rows: Balance[]
  status: BalanceStatus
  lastPaidOn?: string
}

function statusOf(rows: readonly Balance[]): BalanceStatus {
  if (rows.some((row) => row.balance < 0)) return 'debt'
  if (rows.some((row) => row.balance > 0)) return 'prepaid'
  return 'settled'
}

const ORDER: Record<BalanceStatus, number> = { debt: 0, prepaid: 1, settled: 2 }

export function groupByStudent(balances: readonly Balance[]): StudentBalance[] {
  const byStudent = new Map<string, Balance[]>()
  for (const row of balances) {
    byStudent.set(row.tutorStudentId, [...(byStudent.get(row.tutorStudentId) ?? []), row])
  }
  const students = [...byStudent].map(([tutorStudentId, rows]) => ({
    tutorStudentId,
    rows,
    status: statusOf(rows),
    lastPaidOn: rows
      .map((row) => row.lastPaidOn)
      .filter((day): day is string => day !== undefined)
      .sort()
      .at(-1),
  }))
  return students.sort((a, b) => ORDER[a.status] - ORDER[b.status])
}

// What students owe, per currency, as positive amounts.
export function owedTotals(balances: readonly Balance[]): { currency: string; amount: number }[] {
  const totals = new Map<string, number>()
  for (const row of balances) {
    if (row.balance < 0) totals.set(row.currency, (totals.get(row.currency) ?? 0) - row.balance)
  }
  return [...totals].map(([currency, amount]) => ({ currency, amount }))
}
