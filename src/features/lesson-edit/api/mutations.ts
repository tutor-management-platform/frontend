import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { UpdateLessonData, UpdateLessonRequest } from '@/shared/api'
import {
  handleApiError,
  isNotFoundError,
  queryKeys,
  scheduleConflicts,
  skipErrorToast,
  updateLesson,
} from '@/shared/api'

// The dialog owns success UX (toast + close); errors are toasted once here.
// A lesson deleted elsewhere is refetched so the details sheet shows its
// not-found state instead of the stale lesson. Price and time decide what a
// lesson earns and in which month, so finances refresh too. Taken dates of a
// series are not toasted: the dialog lists them.
export function useUpdateLesson(lessonId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      scope,
      skipConflicts,
      ...body
    }: UpdateLessonRequest & NonNullable<UpdateLessonData['query']>) =>
      updateLesson({
        path: { lesson_id: lessonId },
        body,
        query: { scope, skipConflicts },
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
      if (scheduleConflicts(error).length === 0) handleApiError(error)
      if (isNotFoundError(error)) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.lessons.all })
      }
    },
  })
}
