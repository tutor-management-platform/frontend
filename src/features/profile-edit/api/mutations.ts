import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { toUser } from '@/entities/user'
import { queryKeys, skipErrorToast, updateMe, type UserUpdateRequest } from '@/shared/api'

// The saved profile replaces the session in place, so the sidebar and every
// screen reading the user see the change without a refetch. The UI follows a
// language only when the request changed it.
export function useUpdateProfile() {
  const queryClient = useQueryClient()
  const { i18n } = useTranslation()
  return useMutation({
    mutationFn: async (body: UserUpdateRequest) => {
      const {
        data: { data },
      } = await updateMe({ body, throwOnError: true, ...skipErrorToast })
      return toUser(data)
    },
    onSuccess: (user, body) => {
      queryClient.setQueryData(queryKeys.session, user)
      if (body.locale) void i18n.changeLanguage(body.locale)
    },
  })
}
