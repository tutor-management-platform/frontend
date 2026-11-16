import { hasCharges, isChargedIn, suggestCurrency } from './currency'
import type { Balance } from './types'

function row(overrides: Partial<Balance>): Balance {
  return {
    tutorStudentId: 'olena',
    currency: 'PLN',
    charged: 90,
    paid: 0,
    balance: -90,
    lastChargedOn: '2026-11-03',
    ...overrides,
  }
}

describe('suggestCurrency', () => {
  it('picks the currency of the latest charge', () => {
    const balances = [
      row({ currency: 'PLN', lastChargedOn: '2026-10-01' }),
      row({ currency: 'EUR', lastChargedOn: '2026-11-10' }),
    ]

    expect(suggestCurrency(balances, 'olena', 'PLN')).toBe('EUR')
  })

  it('ignores other students and prepayments without charges', () => {
    const balances = [
      row({ tutorStudentId: 'maks', currency: 'USD' }),
      row({ currency: 'EUR', charged: 0, lastChargedOn: undefined }),
    ]

    expect(suggestCurrency(balances, 'olena', 'PLN')).toBe('PLN')
  })

  it('falls back to the account currency for a student without charges', () => {
    expect(suggestCurrency([], 'olena', 'PLN')).toBe('PLN')
  })
})

describe('isChargedIn', () => {
  it('tells whether the student has charges in a currency', () => {
    const balances = [row({ currency: 'PLN' }), row({ currency: 'EUR', charged: 0 })]

    expect(isChargedIn(balances, 'olena', 'PLN')).toBe(true)
    expect(isChargedIn(balances, 'olena', 'EUR')).toBe(false)
    expect(hasCharges(balances, 'olena')).toBe(true)
    expect(hasCharges(balances, 'maks')).toBe(false)
  })
})
