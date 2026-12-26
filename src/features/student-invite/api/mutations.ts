import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toInvitation } from '@/entities/invitation'
import { inviteStudent, queryKeys, skipErrorToast } from '@/shared/api'

export function useInviteStudent() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (email: string) => {
      const {
        data: { data },
      } = await inviteStudent({
        body: { email },
        throwOnError: true,
        ...skipErrorToast,
      })
      return toInvitation(data)
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.invitations.all }),
  })
}
