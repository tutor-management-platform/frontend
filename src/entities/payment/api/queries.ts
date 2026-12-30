import { keepPreviousData, queryOptions, useQuery } from '@tanstack/react-query'
import {
  fetchAllPages,
  getBalances,
  getMonthlyFigures,
  getPayments,
  queryKeys,
  skipErrorToast,
} from '@/shared/api'
import { toBalance, toMonthlyFigure, toPayment } from '../model/mapper'
import { monthRange } from '../model/month'

// One calendar month ('YYYY-MM') of payments, newest first, every page of it:
// the month total must cover all payments, not the first page.
export function monthPaymentsQueryOptions(month: string) {
  return queryOptions({
    queryKey: queryKeys.payments.month(month),
    queryFn: async () => {
      const { from, to } = monthRange(month)
      const answers = await fetchAllPages((paging) =>
        getPayments({ query: { from, to, ...paging }, throwOnError: true, ...skipErrorToast }),
      )
      const payments = answers.map(toPayment)
      const totals = new Map<string, number>()
      for (const payment of payments) {
        totals.set(payment.currency, (totals.get(payment.currency) ?? 0) + payment.amount)
      }
      return {
        month,
        payments,
        totals: [...totals].map(([currency, amount]) => ({ currency, amount })),
      }
    },
  })
}

export function useMonthPayments(month: string) {
  return useQuery({ ...monthPaymentsQueryOptions(month), placeholderData: keepPreviousData })
}

export function balancesQueryOptions() {
  return queryOptions({
    queryKey: queryKeys.finance.balances,
    queryFn: async () => {
      const {
        data: { data },
      } = await getBalances({ throwOnError: true, ...skipErrorToast })
      return data.map(toBalance)
    },
  })
}

export function useBalances() {
  return useQuery(balancesQueryOptions())
}

// The last twelve months, oldest first, ending with the tutor's current month.
export function monthlyFiguresQueryOptions() {
  return queryOptions({
    queryKey: queryKeys.finance.monthly,
    queryFn: async () => {
      const {
        data: { data },
      } = await getMonthlyFigures({ query: { months: 12 }, throwOnError: true, ...skipErrorToast })
      return data.map(toMonthlyFigure)
    },
  })
}

export function useMonthlyFigures() {
  return useQuery(monthlyFiguresQueryOptions())
}
