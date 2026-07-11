import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import type { User } from '@/entities/user'
import { SESSION_EXPIRED, queryKeys, sessionEvents } from '@/shared/api'

// Listens for the Axios interceptor's session-expired signal (#3). Settles the
// session to unauthenticated WITHOUT refetching (invalidate would re-run me() →
// 401 → expired → loop), then redirects to /login. Mount once, app-wide.
export function useSessionExpiry() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  useEffect(() => {
    const onExpired = () => {
      queryClient.setQueryData<User | null>(queryKeys.session, null)
      void navigate({ to: '/login' })
    }
    sessionEvents.addEventListener(SESSION_EXPIRED, onExpired)
    return () => sessionEvents.removeEventListener(SESSION_EXPIRED, onExpired)
  }, [queryClient, navigate])
}
