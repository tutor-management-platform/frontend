import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { SetLessonAttendanceRequest } from '@/shared/api'
import {
  handleApiError,
  queryKeys,
  resetLessonAttendance,
  setLessonAttendance,
  skipErrorToast,
} from '@/shared/api'

// An uncharged absence takes the lesson off that student's bill, so finances
// refresh with the attendance.
function useInvalidateAttendance(lessonId: string) {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.lessons.attendance(lessonId) }),
      queryClient.invalidateQueries({ queryKey: queryKeys.finance.all }),
    ])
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
