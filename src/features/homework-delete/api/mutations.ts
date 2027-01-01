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
    onSuccess: (_, homeworkId) => {
      toast.success(t('homeworks.delete.success'))
      void queryClient.invalidateQueries({ queryKey: queryKeys.homework.lists })
      // The page of the deleted homework may still be on screen until it
      // navigates away, where a refetch would answer 404: its entry is only
      // marked stale, so the next visit asks the API and finds it gone.
      void queryClient.invalidateQueries({
        queryKey: queryKeys.homework.detail(homeworkId),
        refetchType: 'none',
      })
    },
    onError: () => {
      toast.error(t('homeworks.delete.failed'))
    },
  })
}
