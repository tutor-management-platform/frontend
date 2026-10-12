import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { type IntegrationProvider, useIntegrationCopy } from '@/entities/integration'

export const CONSENT_ERRORS = ['cancelled', 'oauth_failed', 'account_conflict'] as const

export type ConsentError = (typeof CONSENT_ERRORS)[number]

export interface ConsentResult {
  connected?: IntegrationProvider
  error?: ConsentError
}

// Reports the outcome the backend put in the query string, then lets the caller
// drop it so a reload does not report it twice. The backend lands here with a
// full page load, and this effect runs before the root <Toaster> subscribes, so
// the toast waits for the next tick. The fixed id keeps StrictMode's double
// effect from stacking two toasts.
export function useConsentResultToast(result: ConsentResult, onReported: () => void) {
  const { t } = useTranslation()
  const { providerName } = useIntegrationCopy()
  const { connected, error } = result

  useEffect(() => {
    if (!connected && !error) return

    const timer = window.setTimeout(() => {
      const id = 'integration-consent-result'
      if (error) {
        toast.error(t(`settings.integrations.result.${error}`), { id })
      } else if (connected) {
        toast.success(
          t('settings.integrations.result.connected', { name: providerName(connected) }),
          { id },
        )
      }
      onReported()
    })
    return () => window.clearTimeout(timer)
  }, [connected, error, onReported, providerName, t])
}
