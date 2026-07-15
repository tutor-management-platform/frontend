import { queryOptions, useQuery } from '@tanstack/react-query'
// Collision-suffixed generated names (no operationIds in the backend spec yet):
// the `…1` variants are the /api/students endpoints. Aliased here only.
import {
  getAll1 as getStudentsRequest,
  getById1 as getStudentRequest,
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
      // The list endpoint returns a Spring Page wrapper, not a bare array.
      return (data.content ?? []).map(toRosterStudent)
    },
  })
}

export function studentQueryOptions(id: string) {
  return queryOptions({
    queryKey: queryKeys.students.detail(id),
    queryFn: async () => {
      const { data } = await getStudentRequest({ path: { id }, throwOnError: true })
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
