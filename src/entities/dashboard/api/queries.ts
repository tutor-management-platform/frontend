import { queryOptions, useQuery } from '@tanstack/react-query'
import { getDashboard, queryKeys, skipErrorToast } from '@/shared/api'
import { toDashboard } from '../model/mapper'

// Always stale: lessons, homework and payments change on other pages, and those
// do not have to know about this answer.
export function dashboardQueryOptions() {
  return queryOptions({
    queryKey: queryKeys.dashboard,
    queryFn: async () => {
      const {
        data: { data },
      } = await getDashboard({ throwOnError: true, ...skipErrorToast })
      return toDashboard(data)
    },
    staleTime: 0,
  })
}

export function useDashboard() {
  return useQuery(dashboardQueryOptions())
}
