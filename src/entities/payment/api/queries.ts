import { keepPreviousData, queryOptions, useQuery } from '@tanstack/react-query'
import { getBalances, getPayments, queryKeys, skipErrorToast } from '@/shared/api'
import type { Payment } from '../model/types'
import { toBalance, toPayment } from '../model/mapper'
import { monthRange } from '../model/month'

// One calendar month ('YYYY-MM') of payments, newest first, every page of it:
// the month total must cover all payments, not the first page.
export function monthPaymentsQueryOptions(month: string) {
  return queryOptions({
    queryKey: queryKeys.payments.month(month),
    queryFn: async () => {
      const { from, to } = monthRange(month)
      const payments: Payment[] = []
      for (let page = 0; ; page += 1) {
        const { data } = await getPayments({
          query: { from, to, page, size: 100 },
          throwOnError: true,
          ...skipErrorToast,
        })
        payments.push(...(data.content ?? []).map(toPayment))
        if (page + 1 >= (data.totalPages ?? 0)) break
      }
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
    queryKey: queryKeys.balances.all,
    queryFn: async () => {
      const { data } = await getBalances({ throwOnError: true, ...skipErrorToast })
      return data.map(toBalance)
    },
  })
}

export function useBalances() {
  return useQuery(balancesQueryOptions())
}
