import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { toUser } from '@/entities/user'
import { queryKeys, skipErrorToast, updateMe, type UserUpdateRequest } from '@/shared/api'

// The saved profile replaces the session in place, so the sidebar and every
// screen reading the user see the change without a refetch. The UI follows
// the language the user just chose.
export function useUpdateProfile() {
  const queryClient = useQueryClient()
  const { i18n } = useTranslation()
  return useMutation({
    mutationFn: async (body: UserUpdateRequest) => {
      const { data } = await updateMe({ body, throwOnError: true, ...skipErrorToast })
      return toUser(data)
    },
    onSuccess: (user) => {
      queryClient.setQueryData(queryKeys.session, user)
      void i18n.changeLanguage(user.locale)
    },
  })
}
