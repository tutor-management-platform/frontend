import { useQuery } from '@tanstack/react-query'

import { getHomeworkAttachments, queryKeys, skipErrorToast } from '@/shared/api'
import { toHomeworkAttachment } from '../model/attachment'

export function useHomeworkAttachments(homeworkId: string) {
  return useQuery({
    queryKey: queryKeys.homework.attachments(homeworkId),
    queryFn: async ({ signal }) => {
      const {
        data: { data },
      } = await getHomeworkAttachments({
        path: { homework_id: homeworkId },
        signal,
        throwOnError: true,
        ...skipErrorToast,
      })
      return data.map(toHomeworkAttachment)
    },
  })
}
