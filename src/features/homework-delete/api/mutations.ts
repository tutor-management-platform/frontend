import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'

import { deleteHomework, queryKeys, skipErrorToast } from '@/shared/api'

export function useDeleteHomework() {
  const queryClient = useQueryClient()
  const { t } = useTranslation()

  return useMutation({
    mutationFn: async (homeworkId: string) => {
      await deleteHomework({
        path: { homework_id: homeworkId },
        throwOnError: true,
        ...skipErrorToast,
      })
    },
    onSuccess: () => {
      toast.success(t('homeworks.delete.success'))
      // Only the lists: the page of the deleted homework is still on screen
      // until it navigates away, and a refetch there would answer 404.
      void queryClient.invalidateQueries({ queryKey: queryKeys.homework.lists })
    },
    onError: () => {
      toast.error(t('homeworks.delete.failed'))
    },
  })
}
