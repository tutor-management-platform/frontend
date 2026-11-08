import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { SetLessonAttendanceRequest } from '@/shared/api'
import {
  handleApiError,
  queryKeys,
  resetLessonAttendance,
  setLessonAttendance,
  skipErrorToast,
} from '@/shared/api'

function useInvalidateAttendance(lessonId: string) {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: queryKeys.lessons.attendance(lessonId) })
}

export function useMarkAbsent(lessonId: string, tutorStudentId: string) {
  const invalidate = useInvalidateAttendance(lessonId)
  return useMutation({
    mutationFn: (body: Omit<SetLessonAttendanceRequest, 'status'>) =>
      setLessonAttendance({
        path: { lesson_id: lessonId, tutor_student_id: tutorStudentId },
        body: { status: 'ABSENT', ...body },
        throwOnError: true,
        ...skipErrorToast,
      }),
    onSuccess: invalidate,
    onError: (error) => {
      handleApiError(error)
      void invalidate()
    },
  })
}

export function useMarkPresent(lessonId: string, tutorStudentId: string) {
  const invalidate = useInvalidateAttendance(lessonId)
  return useMutation({
    mutationFn: () =>
      resetLessonAttendance({
        path: { lesson_id: lessonId, tutor_student_id: tutorStudentId },
        throwOnError: true,
        ...skipErrorToast,
      }),
    onSuccess: invalidate,
    onError: (error) => {
      handleApiError(error)
      void invalidate()
    },
  })
}
