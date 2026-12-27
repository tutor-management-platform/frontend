import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { LessonScope } from '@/shared/api'
import {
  deleteLesson,
  handleApiError,
  isNotFoundError,
  queryKeys,
  skipErrorToast,
} from '@/shared/api'

// Invalidation is not awaited: the dialog closes the details as soon as the
// API answers 204 instead of waiting for the calendar to refetch. A deleted
// lesson no longer charges anyone, so finances refresh too.
export function useDeleteLesson(lessonId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (scope?: LessonScope) => {
      await deleteLesson({
        path: { lesson_id: lessonId },
        query: { scope },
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
