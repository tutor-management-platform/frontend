import { USER_ROLES } from './register-schema'

export type OAuthRole = (typeof USER_ROLES)[number]

// The backend owns the whole Google flow (Spring oauth2Login): this URL starts it,
// and the backend finishes by setting the auth cookies and redirecting the browser
// back to /auth/callback (?error=oauth_failed on failure). `role` is only honored
// for brand-new accounts; existing users keep theirs.
export function googleAuthUrl(role?: OAuthRole): string {
  const base = import.meta.env.VITE_API_URL || window.location.origin
  const url = new URL('/oauth2/authorization/google', base)
  if (role) url.searchParams.set('role', role)
  return url.toString()
}

export function asOAuthRole(value: string): OAuthRole | undefined {
  return (USER_ROLES as readonly string[]).includes(value) ? (value as OAuthRole) : undefined
}
