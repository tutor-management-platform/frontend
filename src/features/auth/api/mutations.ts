import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import type { LoginRequest, RegisterRequest } from '@/shared/api'
import { handleApiError, login, logout, queryKeys, register } from '@/shared/api'

// The Axios interceptor (#3) toasts errors globally; auth mutations own their own
// UX feedback, so suppress the interceptor toast and toast once in onError.
// Spread (not a literal prop) so the extra field bypasses excess-property checks.
const SKIP_INTERCEPTOR_TOAST = { _skipErrorHandler: true } as const

export function useLogin() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  return useMutation({
    mutationFn: (body: LoginRequest) =>
      login({ body, throwOnError: true, ...SKIP_INTERCEPTOR_TOAST }),
    onSuccess: async () => {
      // The workspace overview lives at `/` behind the auth guard.
      await queryClient.invalidateQueries({ queryKey: queryKeys.session })
      await navigate({ to: '/' })
    },
    onError: handleApiError,
  })
}

export function useRegister() {
  const navigate = useNavigate()
  return useMutation({
    mutationFn: (body: RegisterRequest) =>
      register({ body, throwOnError: true, ...SKIP_INTERCEPTOR_TOAST }),
    // No auto-login: send the user to /login to sign in.
    onSuccess: async () => {
      await navigate({ to: '/login' })
    },
    onError: handleApiError,
  })
}

export function useLogout() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  return useMutation({
    mutationFn: () => logout({ throwOnError: true, ...SKIP_INTERCEPTOR_TOAST }),
    onSuccess: async () => {
      queryClient.clear()
      await navigate({ to: '/login' })
    },
    onError: handleApiError,
  })
}
