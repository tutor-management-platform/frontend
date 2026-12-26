import { queryOptions, useQuery } from '@tanstack/react-query'
import {
  getLesson as getLessonRequest,
  getLessonAttendance as getLessonAttendanceRequest,
  getLessons as getLessonsRequest,
  queryKeys,
  skipErrorToast,
} from '@/shared/api'
import { toLesson, toLessonDetails, toLessonParticipant } from '../model/mapper'
import type { LessonStatus } from '../model/types'

export interface LessonsFilter {
  /** UTC ISO, inclusive. */
  from: string
  /** UTC ISO, exclusive. */
  to: string
  /** Filters by the reported status; no UI yet. */
  status?: LessonStatus
  workspaceId?: string
}

// The calendar owns its error UI (inline retry), so the global toast is skipped.
export function lessonsQueryOptions({ from, to, status, workspaceId }: LessonsFilter) {
  return queryOptions({
    queryKey: queryKeys.lessons.range(from, to, status, workspaceId),
    queryFn: async () => {
      const {
        data: { data },
      } = await getLessonsRequest({
        query: { from, to, status, workspaceId },
        throwOnError: true,
        ...skipErrorToast,
      })
      return data.map(toLesson)
    },
    // Lessons change rarely mid-session; 30s keeps view switching snappy
    // without going stale for long.
    staleTime: 30_000,
  })
}

export function useLessons(filter: LessonsFilter) {
  return useQuery(lessonsQueryOptions(filter))
}

// The details sheet renders its own not-found state, so the toast is skipped.
export function lessonQueryOptions(id: string) {
  return queryOptions({
    queryKey: queryKeys.lessons.detail(id),
    queryFn: async () => {
      const {
        data: { data },
      } = await getLessonRequest({
        path: { lesson_id: id },
        throwOnError: true,
        ...skipErrorToast,
      })
      return toLessonDetails(data)
    },
    staleTime: 30_000,
  })
}

export function useLesson(id: string) {
  return useQuery(lessonQueryOptions(id))
}

// The participants block renders its own error state, so the toast is skipped.
export function lessonAttendanceQueryOptions(lessonId: string) {
  return queryOptions({
    queryKey: queryKeys.lessons.attendance(lessonId),
    queryFn: async () => {
      const {
        data: { data },
      } = await getLessonAttendanceRequest({
        path: { lesson_id: lessonId },
        throwOnError: true,
        ...skipErrorToast,
      })
      return data.map(toLessonParticipant)
    },
    staleTime: 30_000,
  })
}

export function useLessonAttendance(lessonId: string) {
  return useQuery(lessonAttendanceQueryOptions(lessonId))
}
