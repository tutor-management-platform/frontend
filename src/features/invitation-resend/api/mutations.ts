import { useMutation, useQueryClient } from '@tanstack/react-query'
import { queryKeys, resendInvitation, skipErrorToast } from '@/shared/api'

export function useResendInvitation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (invitationId: string) => {
      await resendInvitation({
        path: { invitation_id: invitationId },
        throwOnError: true,
        ...skipErrorToast,
      })
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.invitations.all }),
  })
}
