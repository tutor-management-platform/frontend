import { useCallback } from 'react'
import { createFileRoute, redirect, useNavigate } from '@tanstack/react-router'
import { z } from 'zod'

import { sessionQueryOptions } from '@/entities/user'
import { CONSENT_ERRORS } from '@/features/integration-access'
import { IntegrationsSettingsPage } from '@/pages/settings'
import { zOAuthProvider } from '@/shared/api'

// The backend lands here after an integration consent: ?connected=<provider>
// on success, ?error=<code> otherwise.
const integrationsSearchSchema = z.object({
  connected: zOAuthProvider.optional().catch(undefined),
  error: z.enum(CONSENT_ERRORS).optional().catch(undefined),
})

// Integrations belong to the tutor's workspace; a student is sent to their profile.
export const Route = createFileRoute('/_authenticated/_workspace/settings/integrations')({
  validateSearch: integrationsSearchSchema,
  beforeLoad: async ({ context }) => {
    const user = await context.queryClient.ensureQueryData(sessionQueryOptions())
    if (user.role !== 'TUTOR') throw redirect({ to: '/settings/profile', replace: true })
  },
  component: IntegrationsRoute,
})

function IntegrationsRoute() {
  const consentResult = Route.useSearch()
  const navigate = useNavigate()
  const clearConsentResult = useCallback(() => {
    void navigate({ to: '/settings/integrations', search: {}, replace: true })
  }, [navigate])

  return (
    <IntegrationsSettingsPage
      consentResult={consentResult}
      onConsentResultReported={clearConsentResult}
    />
  )
}
