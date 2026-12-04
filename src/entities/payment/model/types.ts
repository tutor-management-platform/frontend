import type { PaymentMethod } from '@/shared/api'

export type { PaymentMethod }

export const PAYMENT_METHODS = ['CASH', 'CARD', 'BANK_TRANSFER'] as const satisfies readonly PaymentMethod[]

// Money = amount + ISO currency; dates without time (`paidOn`, `last*On`) stay
// 'YYYY-MM-DD' strings and are formatted at render time.
export interface Payment {
  id: string
  tutorStudentId: string
  amount: number
  currency: string
  method: PaymentMethod
  paidOn: string
  note?: string
  createdAt: string
}

// One calendar month ('YYYY-MM') in one currency: what lessons charged and
// what payments brought in. Months without money are zeros, not gaps.
export interface MonthlyFigure {
  month: string
  currency: string
  earned: number
  received: number
}

// One row per student and currency. Positive = prepaid, negative = debt.
export interface Balance {
  tutorStudentId: string
  currency: string
  charged: number
  paid: number
  balance: number
  lastChargedOn?: string
  lastPaidOn?: string
}
