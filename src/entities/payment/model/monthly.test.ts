import { defaultCurrency, figureCurrencies, methodTotals } from './monthly'
import type { MonthlyFigure, Payment } from './types'

function figure(overrides: Partial<MonthlyFigure>): MonthlyFigure {
  return { month: '2026-11', currency: 'PLN', earned: 0, received: 0, ...overrides }
}

function payment(overrides: Partial<Payment>): Payment {
  return {
    id: 'p1',
    tutorStudentId: 'olena',
    amount: 100,
    currency: 'PLN',
    method: 'CASH',
    paidOn: '2026-11-05',
    createdAt: '2026-11-05T10:00:00Z',
    ...overrides,
  }
}

describe('figureCurrencies', () => {
  it('lists each currency once, in API order', () => {
    const figures = [figure({}), figure({ currency: 'EUR' }), figure({ month: '2026-10' })]

    expect(figureCurrencies(figures)).toEqual(['PLN', 'EUR'])
  })
})

describe('defaultCurrency', () => {
  it('prefers the account currency when it has figures', () => {
    expect(defaultCurrency(['EUR', 'PLN'], 'PLN')).toBe('PLN')
  })

  it('falls back to the first currency returned', () => {
    expect(defaultCurrency(['EUR', 'USD'], 'PLN')).toBe('EUR')
  })

  it('answers nothing without figures', () => {
    expect(defaultCurrency([], 'PLN')).toBeUndefined()
  })
})

describe('methodTotals', () => {
  it('sums every method in the currency, zero included, in a fixed order', () => {
    const payments = [
      payment({ method: 'CARD', amount: 50 }),
      payment({ method: 'CASH', amount: 120 }),
      payment({ method: 'CASH', amount: 30 }),
      payment({ method: 'BANK_TRANSFER', amount: 20, currency: 'EUR' }),
    ]

    expect(methodTotals(payments, 'PLN')).toEqual([
      { method: 'CASH', amount: 150 },
      { method: 'CARD', amount: 50 },
      { method: 'BANK_TRANSFER', amount: 0 },
    ])
  })
})
