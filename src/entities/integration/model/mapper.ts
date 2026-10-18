import type { IntegrationResponse } from '@/shared/api'
import type { Integration } from './types'

// wire → domain boundary (see entities/user): a contract drift breaks the build here.
export function toIntegration(dto: IntegrationResponse): Integration {
  return {
    provider: dto.provider,
    connected: dto.connected,
    accountEmail: dto.accountEmail ?? undefined,
    permissions: dto.permissions.map(({ permission, enabled }) => ({ permission, enabled })),
  }
}
