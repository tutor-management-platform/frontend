import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { UpcomingLessonsAction } from '@/shared/api'
import {
  deleteLessonSeries,
  handleApiError,
  isNotFoundError,
  queryKeys,
  skipErrorToast,
} from '@/shared/api'

// Invalidation is not awaited: the dialog closes as soon as the API answers 204.
export function useDeleteLessonSeries(seriesId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (lessons: UpcomingLessonsAction) => {
      await deleteLessonSeries({
        path: { series_id: seriesId },
        query: { lessons },
        throwOnError: true,
        ...skipErrorToast,
      })
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.lessons.all })
      void queryClient.invalidateQueries({ queryKey: queryKeys.finance.all })
    },
    onError: (error) => {
      handleApiError(error)
      if (isNotFoundError(error)) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.lessons.all })
      }
    },
  })
}
