import type { BalanceResponse, MonthlyFigureResponse, PaymentResponse } from '@/shared/api'
import { toBalance, toMonthlyFigure, toPayment } from './mapper'

describe('toPayment', () => {
  it('parses the decimal amount and drops an empty note', () => {
    const dto: PaymentResponse = {
      id: 'p1',
      tutorStudentId: 's1',
      amount: '200.50',
      currency: 'PLN',
      method: 'BANK_TRANSFER',
      paidOn: '2026-11-05',
      note: null,
      createdAt: '2026-11-05T10:00:00Z',
    }

    expect(toPayment(dto)).toEqual({
      id: 'p1',
      tutorStudentId: 's1',
      amount: 200.5,
      currency: 'PLN',
      method: 'BANK_TRANSFER',
      paidOn: '2026-11-05',
      note: undefined,
      createdAt: '2026-11-05T10:00:00Z',
    })
  })
})

describe('toBalance', () => {
  it('keeps a debt negative and leaves missing dates undefined', () => {
    const dto: BalanceResponse = {
      tutorStudentId: 's1',
      currency: 'PLN',
      charged: '270.00',
      paid: '200.00',
      balance: '-70.00',
      lastChargedOn: '2026-11-13',
      lastPaidOn: null,
    }

    expect(toBalance(dto)).toEqual({
      tutorStudentId: 's1',
      currency: 'PLN',
      charged: 270,
      paid: 200,
      balance: -70,
      lastChargedOn: '2026-11-13',
      lastPaidOn: undefined,
    })
  })
})

describe('toMonthlyFigure', () => {
  it('keys the month as YYYY-MM and parses both amounts', () => {
    const dto: MonthlyFigureResponse = {
      month: '2026-11-01',
      currency: 'PLN',
      earned: '270.00',
      received: '0',
    }

    expect(toMonthlyFigure(dto)).toEqual({
      month: '2026-11',
      currency: 'PLN',
      earned: 270,
      received: 0,
    })
  })
})
