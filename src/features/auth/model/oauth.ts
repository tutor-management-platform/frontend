import type { UserRole } from '@/entities/user'

// The backend owns the whole Google flow: this URL starts it, and the backend
// finishes by setting the auth cookies and redirecting the browser back to
// /auth/callback (?error=oauth_failed or ?error=cancelled on failure). A Google
// account with no Lumen account yet lands on /auth/choose-role instead.
// A role skips the role picker for a new account: an invited visitor signs up
// as a student.
export function googleAuthUrl(role?: UserRole): string {
  const base = import.meta.env.VITE_API_URL || window.location.origin
  const url = new URL('/api/v1/auth/google', base)
  if (role) url.searchParams.set('role', role)
  return url.toString()
}
