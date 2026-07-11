import { useSession } from '@/entities/user'
import { useLogin, useLogout, useRegister } from '../api/mutations'

// Thin facade over the session query + auth mutations. No custom context and no
// hand-rolled loading/error state — TanStack Query is the single source of truth.
export function useAuth() {
  const session = useSession()
  const login = useLogin()
  const register = useRegister()
  const logout = useLogout()

  return {
    user: session.data ?? null,
    isAuthenticated: session.isSuccess && session.data != null,
    isLoading: session.isPending,
    login,
    register,
    logout,
  }
}
