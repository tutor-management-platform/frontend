import { queryOptions, useQuery } from '@tanstack/react-query'
import type { MeetingPlatform } from '@/shared/api'
import { listIntegrations, queryKeys } from '@/shared/api'
import { toIntegration } from '../model/mapper'
import type { IntegrationPermission, IntegrationProvider } from '../model/types'

export function integrationsQueryOptions() {
  return queryOptions({
    queryKey: queryKeys.integrations.all,
    queryFn: async () => {
      const {
        data: { data },
      } = await listIntegrations({ throwOnError: true })
      return data.map(toIntegration)
    },
  })
}

export function useIntegrations() {
  return useQuery(integrationsQueryOptions())
}

// Which meeting platforms the tutor may generate links with right now: the
// account is linked and the permission behind the platform is on.
export function useMeetingPlatforms(): Record<MeetingPlatform, boolean> {
  const { data: integrations } = useIntegrations()
  const enabled = (provider: IntegrationProvider, permission: IntegrationPermission) => {
    const integration = integrations?.find((item) => item.provider === provider)
    return Boolean(
      integration?.connected &&
      integration.permissions.some((state) => state.permission === permission && state.enabled),
    )
  }
  return {
    GOOGLE_MEET: enabled('GOOGLE', 'MEET'),
    ZOOM: enabled('ZOOM', 'ZOOM_MEETING'),
  }
}
