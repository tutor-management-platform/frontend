import { queryOptions, useQuery } from '@tanstack/react-query'
import { getMe, isUnauthorizedError, queryKeys, refreshSession } from '@/shared/api'
import type { User } from '../model/types'
import { toUser } from '../model/mapper'

// Session query: the current user (GET /api/v1/users/me) as a clean domain `User`.
// Cookie-based; the Axios interceptor (#3) handles silent token refresh, so we
// never retry a 401 here and only refetch on explicit invalidation.
// Exposed as `queryOptions` so route guards can `ensureQueryData` the same query.
export function sessionQueryOptions() {
  return queryOptions({
    queryKey: queryKeys.session,
    queryFn: async () => {
      const {
        data: { data },
      } = await getMe({ throwOnError: true })
      return toUser(data)
    },
    staleTime: Infinity,
    retry: false,
  })
}

export function useSession() {
  return useQuery(sessionQueryOptions())
}

const quietly = { _retry: true, _skipErrorHandler: true } as const

async function me(): Promise<User> {
  const {
    data: { data },
  } = await getMe({ throwOnError: true, ...quietly })
  return toUser(data)
}

// For public pages: asks who the visitor is without sending a stranger to
// /login. The request bypasses the refresh interceptor, refreshes once by hand
// and settles to null when there is no session. Nothing is cached once the page
// is left, so coming back after signing in never shows the old answer.
export function optionalSessionQueryOptions() {
  return queryOptions({
    queryKey: [...queryKeys.session, 'optional'],
    queryFn: async (): Promise<User | null> => {
      try {
        return await me()
      } catch (error) {
        if (!isUnauthorizedError(error)) throw error
      }
      try {
        await refreshSession()
        return await me()
      } catch (error) {
        if (isUnauthorizedError(error)) return null
        throw error
      }
    },
    retry: false,
    gcTime: 0,
  })
}
