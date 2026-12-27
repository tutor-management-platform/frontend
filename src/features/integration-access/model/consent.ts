import type { IntegrationPermission, IntegrationProvider } from '@/entities/integration'
import { emitSessionExpired, refreshSession } from '@/shared/api'
import { leaveFor } from './navigation'

// The backend runs the whole consent: this URL starts it, and the browser comes
// back to /settings/integrations with ?connected=<provider> or ?error=<code>. No permissions
// means "all of them".
export function integrationConnectUrl(
  provider: IntegrationProvider,
  permissions: readonly IntegrationPermission[] = [],
): string {
  const base = import.meta.env.VITE_API_URL || window.location.origin
  const url = new URL(`/api/v1/integrations/${provider}/connect`, base)
  permissions.forEach((permission) => url.searchParams.append('permission', permission))
  return url.toString()
}

// A full-page navigation never meets the 401 → refresh interceptor, so the
// access cookie is renewed first — a stale one would end the consent in a 401.
// The promise settles only if the browser restores this page from the
// back/forward cache, so callers stay pending while the browser is away.
export async function startConsent(
  provider: IntegrationProvider,
  permissions?: readonly IntegrationPermission[],
): Promise<void> {
  try {
    await refreshSession()
  } catch {
    emitSessionExpired()
    return
  }

  const restored = new Promise<void>((resolve) => {
    window.addEventListener('pageshow', () => resolve(), { once: true })
  })
  leaveFor(integrationConnectUrl(provider, permissions))
  await restored
}
