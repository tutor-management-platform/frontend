import { useMutation, useQueryClient } from '@tanstack/react-query'
import { acceptInvitation, declineInvitation, queryKeys } from '@/shared/api'

export function useAcceptInvitation(token: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      await acceptInvitation({ path: { token }, throwOnError: true })
    },
    onError: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.invitations.preview(token) }),
  })
}

export function useDeclineInvitation(token: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      await declineInvitation({ path: { token }, throwOnError: true })
    },
    onError: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.invitations.preview(token) }),
  })
}
