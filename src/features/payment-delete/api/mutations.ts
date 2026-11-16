import { useMutation, useQueryClient } from '@tanstack/react-query'
import { deletePayment, queryKeys } from '@/shared/api'

export function useDeletePayment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (paymentId: string) =>
      deletePayment({ path: { payment_id: paymentId }, throwOnError: true }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.payments.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.balances.all }),
      ])
    },
  })
}
