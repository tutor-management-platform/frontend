import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { UpdateLessonSeriesRequest } from '@/shared/api'
import {
  handleApiError,
  isNotFoundError,
  queryKeys,
  scheduleConflicts,
  skipErrorToast,
  updateLessonSeries,
} from '@/shared/api'

// Taken dates are not toasted: the form lists them and offers to save without them.
export function useUpdateLessonSeries(seriesId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      body,
      skipConflicts,
    }: {
      body: UpdateLessonSeriesRequest
      skipConflicts: boolean
    }) =>
      updateLessonSeries({
        path: { series_id: seriesId },
        body,
        query: { skipConflicts },
        throwOnError: true,
        ...skipErrorToast,
      }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.lessons.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.finance.all }),
      ])
    },
    onError: (error) => {
      if (scheduleConflicts(error).length > 0) return
      handleApiError(error)
      if (isNotFoundError(error)) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.lessons.all })
      }
    },
  })
}
