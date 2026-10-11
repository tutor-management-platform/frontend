import { useTranslation } from 'react-i18next'
import {
  allPermissionsEnabled,
  type Integration,
  useIntegrationCopy,
} from '@/entities/integration'
import { Button, Spinner } from '@/shared/ui'
import { useConnectIntegration, useIntegrationAccessPending } from '../api/mutations'

// One consent for every permission that is still off. For an account that was
// never linked it doubles as the connect action.
export function AllowAllButton({ integration }: { integration: Integration }) {
  const { t } = useTranslation()
  const { providerName } = useIntegrationCopy()
  const connect = useConnectIntegration(integration.provider)
  const busy = useIntegrationAccessPending(integration.provider)

  if (integration.connected && allPermissionsEnabled(integration)) return null

  return (
    <Button
      variant={integration.connected ? 'outline' : 'default'}
      size="sm"
      disabled={busy}
      onClick={() => connect.mutate(undefined)}
    >
      {connect.isPending && <Spinner data-icon="inline-start" />}
      {integration.connected
        ? t('settings.integrations.allowAll')
        : t('settings.integrations.connect', { name: providerName(integration.provider) })}
    </Button>
  )
}
