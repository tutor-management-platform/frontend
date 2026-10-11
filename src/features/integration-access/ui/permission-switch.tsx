import {
  type IntegrationProvider,
  type PermissionState,
  useIntegrationCopy,
} from '@/entities/integration'
import { Switch } from '@/shared/ui'
import {
  useConnectIntegration,
  useDisableIntegrationPermission,
  useIntegrationAccessPending,
} from '../api/mutations'

// Turning a permission on leaves for the provider's consent screen; turning it
// off asks the backend to stop using it. The switch shows the target position
// right away and settles back if the request fails.
export function PermissionSwitch({
  provider,
  state,
}: {
  provider: IntegrationProvider
  state: PermissionState
}) {
  const { permissionTitle } = useIntegrationCopy()
  const connect = useConnectIntegration(provider)
  const disable = useDisableIntegrationPermission(provider)
  const busy = useIntegrationAccessPending(provider)

  const target = connect.isPending ? true : disable.isPending ? false : undefined

  return (
    <Switch
      checked={target ?? state.enabled}
      disabled={busy}
      aria-label={permissionTitle(state.permission)}
      onCheckedChange={(checked) => {
        if (checked) connect.mutate([state.permission])
        else disable.mutate(state.permission)
      }}
    />
  )
}
