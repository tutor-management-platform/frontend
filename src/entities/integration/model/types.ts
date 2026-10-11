import type { IntegrationPermission, OAuthProvider } from '@/shared/api'

export type IntegrationProvider = OAuthProvider
export type { IntegrationPermission }

export interface PermissionState {
  permission: IntegrationPermission
  enabled: boolean
}

export interface Integration {
  provider: IntegrationProvider
  /** The account is linked (signed in with it once); permissions may still be off. */
  connected: boolean
  accountEmail?: string
  permissions: PermissionState[]
}

export function allPermissionsEnabled(integration: Integration): boolean {
  return integration.permissions.every((state) => state.enabled)
}
