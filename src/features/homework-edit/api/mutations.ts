import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'

import { queryKeys, skipErrorToast, updateHomework } from '@/shared/api'

export function useEditHomework() {
  const queryClient = useQueryClient()
  const { t } = useTranslation()

  return useMutation({
    mutationFn: async (data: Parameters<typeof updateHomework>[0]) => {
      const { data: response } = await updateHomework({
        ...data,
        throwOnError: true,
        ...skipErrorToast,
      })
      return response
    },
    onSuccess: () => {
      toast.success(t('homeworks.edit.success'))
      void queryClient.invalidateQueries({ queryKey: queryKeys.homework.all })
    },
    onError: () => {
      toast.error(t('homeworks.edit.failed'))
    },
  })
}
