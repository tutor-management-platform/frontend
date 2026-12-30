import { keepPreviousData, queryOptions, useQuery } from '@tanstack/react-query'
import {
  fetchAllPages,
  getStudents as getStudents,
  getStudent as getStudent,
  queryKeys,
  skipErrorToast,
} from '@/shared/api'
import type { StudentStatus } from '../model/types'
import { toRosterStudent } from '../model/mapper'

export function studentsQueryOptions(page: number = 0, status?: StudentStatus) {
  return queryOptions({
    queryKey: queryKeys.students.list(status, page),
    queryFn: async () => {
      const {
        data: { data },
      } = await getStudents({
        query: { page, size: 20, ...(status ? { status } : {}) },
        throwOnError: true,
        ...skipErrorToast, // Сторінка сама обробляє 5xx помилки (FR-8)
      })

      return {
        content: (data.content ?? []).map(toRosterStudent),
        page: data.page ?? 0,
        totalPages: data.totalPages ?? 0,
        totalElements: data.totalElements ?? 0,
      }
    },
  })
}

export function studentQueryOptions(id: string) {
  return queryOptions({
    queryKey: queryKeys.students.detail(id),
    queryFn: async () => {
      const {
        data: { data },
      } = await getStudent({ path: { tutor_student_id: id }, throwOnError: true })
      return toRosterStudent(data)
    },
  })
}

// Keeps the current page on screen while the next page or filter loads.
export function useStudents(page: number = 0, status?: StudentStatus) {
  return useQuery({ ...studentsQueryOptions(page, status), placeholderData: keepPreviousData })
}

export function useStudent(id: string) {
  return useQuery(studentQueryOptions(id))
}

// Every active roster entry, page after page, for pickers that filter on the
// client. The picker renders its own error state, so the toast is skipped.
export function activeRosterQueryOptions() {
  return queryOptions({
    queryKey: queryKeys.students.active,
    queryFn: async () => {
      const students = await fetchAllPages((paging) =>
        getStudents({ query: { ...paging, status: 'ACTIVE' }, throwOnError: true, ...skipErrorToast }),
      )
      return students.map(toRosterStudent)
    },
  })
}

export function useActiveRoster(enabled: boolean) {
  return useQuery({ ...activeRosterQueryOptions(), enabled })
}

// Active and archived students alike: payments and balances outlive archiving.
export function rosterQueryOptions() {
  return queryOptions({
    queryKey: queryKeys.students.roster,
    queryFn: async () => {
      const students = await fetchAllPages((paging) =>
        getStudents({ query: paging, throwOnError: true, ...skipErrorToast }),
      )
      return students.map(toRosterStudent)
    },
  })
}

export function useRoster() {
  return useQuery(rosterQueryOptions())
}
