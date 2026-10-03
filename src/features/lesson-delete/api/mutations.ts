import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  deleteLesson,
  handleApiError,
  isNotFoundError,
  queryKeys,
  skipErrorToast,
} from '@/shared/api'

// Invalidation is not awaited: the dialog closes the details as soon as the
// API answers 204 instead of waiting for the calendar to refetch.
export function useDeleteLesson(lessonId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      await deleteLesson({
        path: { lesson_id: lessonId },
        throwOnError: true,
        ...skipErrorToast,
      })
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.lessons.all })
    },
    onError: (error) => {
      handleApiError(error)
      if (isNotFoundError(error)) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.lessons.all })
      }
    },
  })
}
