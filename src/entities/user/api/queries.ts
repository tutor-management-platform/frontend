import { useQuery } from '@tanstack/react-query'
import { me, queryKeys } from '@/shared/api'
import { toUser } from '../model/mapper'

// Session query: the current user (GET /api/users/me) as a clean domain `User`.
// Cookie-based; the Axios interceptor (#3) handles silent token refresh, so we
// never retry a 401 here and only refetch on explicit invalidation.
export function useSession() {
  return useQuery({
    queryKey: queryKeys.session,
    queryFn: async () => {
      const { data } = await me({ throwOnError: true })
      return toUser(data)
    },
    staleTime: Infinity,
    retry: false,
  })
}
