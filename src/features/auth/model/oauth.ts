import { USER_ROLES } from './register-schema'

export type OAuthRole = (typeof USER_ROLES)[number]

// The backend owns the whole Google flow: this URL starts it, and the backend
// finishes by setting the auth cookies and redirecting the browser back to
// /auth/callback (?error=oauth_failed or ?error=cancelled on failure).
// TODO: `role` is still sent but the backend ignores it and makes every Google
// sign-up a TUTOR — either restore the parameter server-side or drop the role
// choice from the sign-up UI.
export function googleAuthUrl(role?: OAuthRole): string {
  const base = import.meta.env.VITE_API_URL || window.location.origin
  const url = new URL('/api/auth/google', base)
  if (role) url.searchParams.set('role', role)
  return url.toString()
}

export function asOAuthRole(value: string): OAuthRole | undefined {
  return (USER_ROLES as readonly string[]).includes(value) ? (value as OAuthRole) : undefined
}
