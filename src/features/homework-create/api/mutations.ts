import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'

import { createHomework, queryKeys, skipErrorToast } from '@/shared/api'

export function useCreateHomework() {
  const queryClient = useQueryClient()
  const { t } = useTranslation()

  return useMutation({
    mutationFn: async (body: Parameters<typeof createHomework>[0]['body']) => {
      const {
        data: { data },
      } = await createHomework({ body, throwOnError: true, ...skipErrorToast })
      return data
    },
    onSuccess: (homework) => {
      toast.success(t('homeworks.create.success', { title: homework.title }))
      void queryClient.invalidateQueries({ queryKey: queryKeys.homework.all })
    },
    onError: () => {
      toast.error(t('homeworks.create.failed'))
    },
  })
}
