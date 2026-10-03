import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { UpdateLessonRequest } from '@/shared/api'
import {
  handleApiError,
  isNotFoundError,
  queryKeys,
  skipErrorToast,
  updateLesson,
} from '@/shared/api'

// The dialog owns success UX (toast + close); errors are toasted once here.
// A lesson deleted elsewhere is refetched so the details sheet shows its
// not-found state instead of the stale lesson.
export function useUpdateLesson(lessonId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: UpdateLessonRequest) =>
      updateLesson({
        path: { lesson_id: lessonId },
        body,
        throwOnError: true,
        ...skipErrorToast,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.lessons.all })
    },
    onError: (error) => {
      handleApiError(error)
      if (isNotFoundError(error)) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.lessons.all })
      }
    },
  })
}
