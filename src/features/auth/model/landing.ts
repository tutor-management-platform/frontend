import { pendingInvitation } from '@/shared/lib'

// Where a fresh session goes: back to the invitation the visitor opened before
// signing in, or to the overview.
export function signInLanding() {
  const token = pendingInvitation.take()
  return token ? { to: '/invitations/$token' as const, params: { token } } : { to: '/' as const }
}
