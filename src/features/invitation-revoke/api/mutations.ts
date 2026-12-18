import { useMutation, useQueryClient } from '@tanstack/react-query'
import { queryKeys, revokeInvitation } from '@/shared/api'

export function useRevokeInvitation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (invitationId: string) => {
      await revokeInvitation({ path: { invitation_id: invitationId }, throwOnError: true })
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.invitations.all }),
  })
}
