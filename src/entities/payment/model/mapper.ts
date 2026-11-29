import type { BalanceResponse, MonthlyFigureResponse, PaymentResponse } from '@/shared/api'
import { toAmount } from '@/shared/lib'
import type { Balance, MonthlyFigure, Payment } from './types'

export function toPayment(dto: PaymentResponse): Payment {
  return {
    id: dto.id,
    tutorStudentId: dto.tutorStudentId,
    amount: toAmount(dto.amount) ?? 0,
    currency: dto.currency,
    method: dto.method,
    paidOn: dto.paidOn,
    note: dto.note ?? undefined,
    createdAt: dto.createdAt,
  }
}

export function toBalance(dto: BalanceResponse): Balance {
  return {
    tutorStudentId: dto.tutorStudentId,
    currency: dto.currency,
    charged: toAmount(dto.charged) ?? 0,
    paid: toAmount(dto.paid) ?? 0,
    balance: toAmount(dto.balance) ?? 0,
    lastChargedOn: dto.lastChargedOn ?? undefined,
    lastPaidOn: dto.lastPaidOn ?? undefined,
  }
}

export function toMonthlyFigure(dto: MonthlyFigureResponse): MonthlyFigure {
  return {
    month: dto.month.slice(0, 7),
    currency: dto.currency,
    earned: toAmount(dto.earned) ?? 0,
    received: toAmount(dto.received) ?? 0,
  }
}
