import { useCallback } from 'react'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { z } from 'zod'

import { CONSENT_ERRORS } from '@/features/integration-access'
import { SettingsPage } from '@/pages/settings'
import { zOAuthProvider } from '@/shared/api'

// The backend lands here after an integration consent: ?connected=<provider>
// on success, ?error=<code> otherwise.
const settingsSearchSchema = z.object({
  connected: zOAuthProvider.optional().catch(undefined),
  error: z.enum(CONSENT_ERRORS).optional().catch(undefined),
})

export const Route = createFileRoute('/_authenticated/_workspace/settings')({
  validateSearch: settingsSearchSchema,
  component: SettingsRoute,
})

function SettingsRoute() {
  const consentResult = Route.useSearch()
  const navigate = useNavigate()
  const clearConsentResult = useCallback(() => {
    void navigate({ to: '/settings', search: {}, replace: true })
  }, [navigate])

  return <SettingsPage consentResult={consentResult} onConsentResultReported={clearConsentResult} />
}
