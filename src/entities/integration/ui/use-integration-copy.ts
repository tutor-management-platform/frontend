import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import type { IntegrationPermission, IntegrationProvider } from '../model/types'

export function useIntegrationCopy() {
  const { t } = useTranslation()
  return useMemo(
    () => ({
      providerName: (provider: IntegrationProvider) =>
        t(`integrations.providers.${provider}.name`),
      permissionTitle: (permission: IntegrationPermission) =>
        t(`integrations.permissions.${permission}.title`),
      permissionDescription: (permission: IntegrationPermission) =>
        t(`integrations.permissions.${permission}.description`),
    }),
    [t],
  )
}
