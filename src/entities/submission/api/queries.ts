import { queryOptions, useQuery } from '@tanstack/react-query'

import { getHomeworkSubmission, queryKeys, skipErrorToast } from '@/shared/api'
import { toSubmission } from '../model/mapper'

// The student's own work on one homework; null until they first touch it.
export function submissionQueryOptions(homeworkId: string) {
  return queryOptions({
    queryKey: queryKeys.homework.submission(homeworkId),
    queryFn: async ({ signal }) => {
      const {
        data: { data },
      } = await getHomeworkSubmission({
        path: { homework_id: homeworkId },
        signal,
        throwOnError: true,
        ...skipErrorToast,
      })
      return data && toSubmission(data)
    },
  })
}

export function useSubmission(homeworkId: string) {
  return useQuery(submissionQueryOptions(homeworkId))
}
