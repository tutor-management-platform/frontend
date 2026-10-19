import { queryOptions, useQuery } from '@tanstack/react-query'
import { listIntegrations, queryKeys } from '@/shared/api'
import { toIntegration } from '../model/mapper'

export function integrationsQueryOptions() {
  return queryOptions({
    queryKey: queryKeys.integrations.all,
    queryFn: async () => {
      const { data } = await listIntegrations({ throwOnError: true })
      return data.map(toIntegration)
    },
  })
}

export function useIntegrations() {
  return useQuery(integrationsQueryOptions())
}

export function useMeetEnabled() {
  const { data: integrations } = useIntegrations()
  const google = integrations?.find((integration) => integration.provider === 'GOOGLE')
  return Boolean(
    google?.connected &&
    google.permissions.some((state) => state.permission === 'MEET' && state.enabled),
  )
}
