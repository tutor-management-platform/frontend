// The backend owns the whole Google flow: this URL starts it, and the backend
// finishes by setting the auth cookies and redirecting the browser back to
// /auth/callback (?error=oauth_failed or ?error=cancelled on failure). A Google
// account with no Lumen account yet lands on /auth/choose-role instead.
export function googleAuthUrl(): string {
  const base = import.meta.env.VITE_API_URL || window.location.origin
  return new URL('/api/auth/google', base).toString()
}
