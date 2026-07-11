import { useQuery } from '@tanstack/react-query'
import { me } from '@/shared/api'
import { toUser } from '../model/mapper'

export const userKeys = {
  all: ['user'] as const,
  current: () => [...userKeys.all, 'current'] as const,
}

// Current user (GET /api/users/me) as a clean domain `User`.
export function useCurrentUser() {
  return useQuery({
    queryKey: userKeys.current(),
    queryFn: async () => {
      const { data } = await me({ throwOnError: true })
      return toUser(data)
    },
  })
}
