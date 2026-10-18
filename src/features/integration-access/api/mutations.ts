import { useIsMutating, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import {
  type IntegrationPermission,
  type IntegrationProvider,
  useIntegrationCopy,
} from '@/entities/integration'
import { disableIntegrationPermission, queryKeys } from '@/shared/api'
import { startConsent } from '../model/consent'

// Every access change of one provider shares this key, so a card can lock all
// its controls while any of them is in flight.
function accessKey(provider: IntegrationProvider) {
  return ['integration-access', provider] as const
}

export function useIntegrationAccessPending(provider: IntegrationProvider): boolean {
  return useIsMutating({ mutationKey: accessKey(provider) }) > 0
}

export function useConnectIntegration(provider: IntegrationProvider) {
  return useMutation({
    mutationKey: accessKey(provider),
    mutationFn: (permissions?: readonly IntegrationPermission[]) =>
      startConsent(provider, permissions),
  })
}

// Invalidation is awaited: the switch keeps showing "off" until the refetched
// list agrees, instead of flicking back on for a moment.
export function useDisableIntegrationPermission(provider: IntegrationProvider) {
  const { t } = useTranslation()
  const { permissionTitle } = useIntegrationCopy()
  const queryClient = useQueryClient()
  return useMutation({
    mutationKey: accessKey(provider),
    mutationFn: async (permission: IntegrationPermission) => {
      await disableIntegrationPermission({ path: { provider, permission }, throwOnError: true })
    },
    onSuccess: async (_, permission) => {
      toast.success(t('settings.integrations.turnedOff', { name: permissionTitle(permission) }))
      await queryClient.invalidateQueries({ queryKey: queryKeys.integrations.all })
    },
  })
}
