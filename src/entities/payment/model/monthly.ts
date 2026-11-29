import type { MonthlyFigure, Payment, PaymentMethod } from './types'
import { PAYMENT_METHODS } from './types'

export function figureCurrencies(figures: readonly MonthlyFigure[]): string[] {
  return [...new Set(figures.map((figure) => figure.currency))]
}

// The account currency leads when it has figures; otherwise the first one the API returned.
export function defaultCurrency(currencies: readonly string[], account: string): string | undefined {
  return currencies.includes(account) ? account : currencies[0]
}

export function methodTotals(
  payments: readonly Payment[],
  currency: string,
): { method: PaymentMethod; amount: number }[] {
  return PAYMENT_METHODS.map((method) => ({
    method,
    amount: payments
      .filter((payment) => payment.method === method && payment.currency === currency)
      .reduce((sum, payment) => sum + payment.amount, 0),
  }))
}
