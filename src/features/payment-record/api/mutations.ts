import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { RecordPaymentRequest } from '@/shared/api'
import { queryKeys, recordPayment } from '@/shared/api'

export function useRecordPayment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: RecordPaymentRequest) => recordPayment({ body, throwOnError: true }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.payments.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.balances.all }),
      ])
    },
  })
}
