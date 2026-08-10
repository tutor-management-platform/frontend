import { queryOptions, useQuery } from '@tanstack/react-query'
import {
  getStudent as getStudentRequest,
  getStudents as getStudentsRequest,
  queryKeys,
} from '@/shared/api'
import type { StudentStatus } from '../model/types'
import { toRosterStudent } from '../model/mapper'

// Exposed as `queryOptions` so route loaders can `ensureQueryData` the same query.
export function studentsQueryOptions(status?: StudentStatus) {
  return queryOptions({
    queryKey: queryKeys.students.list(status),
    queryFn: async () => {
      const { data } = await getStudentsRequest({
        query: status ? { status } : undefined,
        throwOnError: true,
      })
      // The list endpoint returns a paginated wrapper, not a bare array.
      return data.content.map(toRosterStudent)
    },
  })
}

export function studentQueryOptions(id: string) {
  return queryOptions({
    queryKey: queryKeys.students.detail(id),
    queryFn: async () => {
      const { data } = await getStudentRequest({
        path: { tutor_student_id: id },
        throwOnError: true,
      })
      return toRosterStudent(data)
    },
  })
}

export function useStudents(status?: StudentStatus) {
  return useQuery(studentsQueryOptions(status))
}

export function useStudent(id: string) {
  return useQuery(studentQueryOptions(id))
}
