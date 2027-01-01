import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { CreateLessonRequest, CreateLessonSeriesRequest } from '@/shared/api'
import {
  createLesson,
  createLessonSeries,
  handleApiError,
  queryKeys,
  scheduleConflicts,
  skipErrorToast,
} from '@/shared/api'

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
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard }),
      ])
    },
    onError: handleApiError,
  })
}

// Taken dates are not toasted: the form lists them and offers to go on without them.
export function useCreateLessonSeries() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      body,
      skipConflicts,
    }: {
      body: CreateLessonSeriesRequest
      skipConflicts: boolean
    }) => {
      const {
        data: { data },
      } = await createLessonSeries({
        body,
        query: { skipConflicts },
        throwOnError: true,
        ...skipErrorToast,
      })
      return data
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.lessons.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.finance.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard }),
      ])
    },
    onError: (error) => {
      if (scheduleConflicts(error).length === 0) handleApiError(error)
    },
  })
}
