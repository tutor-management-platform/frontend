import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import type { GoogleSignupRequest, LoginRequest, RegisterRequest } from '@/shared/api'
import { signInLanding } from '../model/landing'
import {
  completeGoogleSignup,
  handleApiError,
  login,
  logout,
  queryKeys,
  register,
  skipErrorToast,
} from '@/shared/api'

// Auth mutations own their UX feedback (toast once in onError), so they opt out
// of the interceptor's global toast via the shared `skipErrorToast`.

export function useLogin() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  return useMutation({
    mutationFn: (body: LoginRequest) =>
      login({ body, throwOnError: true, ...skipErrorToast }),
    onSuccess: async () => {
      // The workspace overview lives at `/` behind the auth guard.
      await queryClient.invalidateQueries({ queryKey: queryKeys.session })
      await navigate(signInLanding())
    },
    onError: handleApiError,
  })
}

export function useRegister() {
  const navigate = useNavigate()
  return useMutation({
    mutationFn: (body: RegisterRequest) =>
      register({ body, throwOnError: true, ...skipErrorToast }),
    // No auto-login: send the user to /login to sign in.
    onSuccess: async () => {
      await navigate({ to: '/login' })
    },
    onError: handleApiError,
  })
}

// Errors are left to the caller: an expired Google sign-in (401) sends the
// visitor back to /login instead of toasting the raw backend message.
export function useCompleteGoogleSignup() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  return useMutation({
    mutationFn: (body: GoogleSignupRequest) =>
      completeGoogleSignup({ body, throwOnError: true, ...skipErrorToast }),
    onSuccess: async () => {
      queryClient.removeQueries({ queryKey: queryKeys.googleSignup })
      await queryClient.invalidateQueries({ queryKey: queryKeys.session })
      await navigate(signInLanding())
    },
  })
}

export function useLogout() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  return useMutation({
    mutationFn: () => logout({ throwOnError: true, ...skipErrorToast }),
    onSuccess: async () => {
      queryClient.clear()
      await navigate({ to: '/login' })
    },
    onError: handleApiError,
  })
}
