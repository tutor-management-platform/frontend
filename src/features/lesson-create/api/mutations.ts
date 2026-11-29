import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { CreateLessonRequest } from '@/shared/api'
import { createLesson, handleApiError, queryKeys, skipErrorToast } from '@/shared/api'

// The dialog owns success UX (toast + close); errors are toasted once here
// instead of the global interceptor (same contract as features/auth).
// A lesson created in the past is already earned, so finances refresh too.
export function useCreateLesson() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: CreateLessonRequest) =>
      createLesson({ body, throwOnError: true, ...skipErrorToast }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.lessons.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.finance.all }),
      ])
    },
    onError: handleApiError,
  })
}
