import { Fragment } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  allPermissionsEnabled,
  ConnectionPill,
  type Integration,
  PermissionMark,
  ProviderMark,
  useIntegrationCopy,
} from '@/entities/integration'
import { AllowAllButton, PermissionSwitch } from '@/features/integration-access'
import {
  Card,
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemSeparator,
  ItemTitle,
} from '@/shared/ui'

// One card per provider: the provider row on top, then one row per permission
// the backend offers, divided by hairlines.
export function IntegrationCard({ integration }: { integration: Integration }) {
  const { providerName, permissionTitle, permissionDescription } = useIntegrationCopy()
  const reducedMotion = useReducedMotion() ?? false
  const showAllowAll = !(integration.connected && allPermissionsEnabled(integration))

  return (
    <Card className="gap-0 rounded-2xl py-0">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3.5">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted">
            <ProviderMark provider={integration.provider} className="size-4.5" />
          </div>
          <div className="flex min-w-0 flex-col">
            <span className="text-sm font-medium">{providerName(integration.provider)}</span>
            {integration.accountEmail && (
              <span className="truncate text-xs text-muted-foreground">{integration.accountEmail}</span>
            )}
          </div>
          <ConnectionPill connected={integration.connected} />
        </div>
        <AnimatePresence initial={false}>
          {showAllowAll && (
            <motion.div
              initial={{ opacity: 0, scale: reducedMotion ? 1 : 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: reducedMotion ? 1 : 0.97 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            >
              <AllowAllButton integration={integration} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <ItemGroup className="gap-0 border-t">
        {integration.permissions.map((state, index) => (
          <Fragment key={state.permission}>
            {index > 0 && <ItemSeparator className="my-0" />}
            <Item role="listitem" className="rounded-none px-4 py-3">
              <ItemMedia className="size-8 rounded-lg bg-muted">
                <PermissionMark permission={state.permission} className="size-4" />
              </ItemMedia>
              <ItemContent className="min-w-0">
                <ItemTitle>{permissionTitle(state.permission)}</ItemTitle>
                <ItemDescription className="line-clamp-none">
                  {permissionDescription(state.permission)}
                </ItemDescription>
              </ItemContent>
              <ItemActions>
                <PermissionSwitch provider={integration.provider} state={state} />
              </ItemActions>
            </Item>
          </Fragment>
        ))}
      </ItemGroup>
    </Card>
  )
}
