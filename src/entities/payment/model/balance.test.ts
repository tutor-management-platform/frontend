import { groupByStudent, owedTotals } from './balance'
import type { Balance } from './types'

function row(overrides: Partial<Balance>): Balance {
  return { tutorStudentId: 'olena', currency: 'PLN', charged: 90, paid: 0, balance: -90, ...overrides }
}

describe('groupByStudent', () => {
  it('keeps every currency of a student together and puts debtors first', () => {
    const groups = groupByStudent([
      row({ tutorStudentId: 'maks', balance: 50, lastPaidOn: '2026-10-01' }),
      row({ tutorStudentId: 'olena', balance: 20, currency: 'EUR', lastPaidOn: '2026-11-02' }),
      row({ tutorStudentId: 'iryna', balance: 0 }),
      row({ tutorStudentId: 'olena', balance: -90, lastPaidOn: '2026-10-20' }),
    ])

    expect(groups.map((group) => [group.tutorStudentId, group.status, group.rows.length])).toEqual([
      ['olena', 'debt', 2],
      ['maks', 'prepaid', 1],
      ['iryna', 'settled', 1],
    ])
    expect(groups[0].lastPaidOn).toBe('2026-11-02')
  })
})

describe('owedTotals', () => {
  it('sums only debts, per currency, as positive amounts', () => {
    expect(
      owedTotals([
        row({ balance: -90 }),
        row({ tutorStudentId: 'maks', balance: -30 }),
        row({ currency: 'EUR', balance: -25 }),
        row({ tutorStudentId: 'iryna', balance: 40 }),
      ]),
    ).toEqual([
      { currency: 'PLN', amount: 120 },
      { currency: 'EUR', amount: 25 },
    ])
  })
})
