import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'

import { detachFromHomework, queryKeys, skipErrorToast } from '@/shared/api'

export function useRemoveHomeworkAttachment(homeworkId: string) {
  const queryClient = useQueryClient()
  const { t } = useTranslation()

  return useMutation({
    mutationFn: async (attachmentId: string) => {
      await detachFromHomework({
        path: { homework_id: homeworkId, attachment_id: attachmentId },
        throwOnError: true,
        ...skipErrorToast,
      })
    },
    onSuccess: () => {
      toast.success(t('homeworks.attachments.remove.success'))
      void queryClient.invalidateQueries({ queryKey: queryKeys.homework.attachments(homeworkId) })
    },
    onError: () => {
      toast.error(t('homeworks.attachments.remove.failed'))
    },
  })
}
