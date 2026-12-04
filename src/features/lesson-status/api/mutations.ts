import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { ChangeLessonStatusRequest } from '@/shared/api'
import {
  changeLessonStatus,
  handleApiError,
  isNotFoundError,
  queryKeys,
  skipErrorToast,
} from '@/shared/api'

// The caller owns the success toast; errors are toasted once here. The whole
// lessons key is invalidated: the calendar shows the status too. Status
// decides whether a lesson charges, so finances refresh as well.
export function useChangeLessonStatus(lessonId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: ChangeLessonStatusRequest) =>
      changeLessonStatus({
        path: { lesson_id: lessonId },
        body,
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
      handleApiError(error)
      if (isNotFoundError(error)) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.lessons.all })
      }
    },
  })
}
