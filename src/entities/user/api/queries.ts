import { queryOptions, useQuery } from '@tanstack/react-query'
import { getMe, queryKeys } from '@/shared/api'
import { toUser } from '../model/mapper'

// Session query: the current user (GET /api/users/me) as a clean domain `User`.
// Cookie-based; the Axios interceptor (#3) handles silent token refresh, so we
// never retry a 401 here and only refetch on explicit invalidation.
// Exposed as `queryOptions` so route guards can `ensureQueryData` the same query.
export function sessionQueryOptions() {
  return queryOptions({
    queryKey: queryKeys.session,
    queryFn: async () => {
      const { data } = await getMe({ throwOnError: true })
      return toUser(data)
    },
    staleTime: Infinity,
    retry: false,
  })
}

export function useSession() {
  return useQuery(sessionQueryOptions())
}
