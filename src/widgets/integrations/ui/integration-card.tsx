import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { useTranslation } from 'react-i18next'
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
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from '@/shared/ui'

// Layered surfaces: the card holds a tinted permissions panel, each permission
// sits in its own white well — one row per permission the backend offers.
export function IntegrationCard({ integration }: { integration: Integration }) {
  const { t } = useTranslation()
  const { providerName, permissionTitle, permissionDescription } = useIntegrationCopy()
  const reducedMotion = useReducedMotion() ?? false
  const name = providerName(integration.provider)
  const showAllowAll = !(integration.connected && allPermissionsEnabled(integration))

  return (
    <Card className="rounded-2xl">
      <CardHeader className="flex items-center gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted">
          <ProviderMark provider={integration.provider} className="size-5" />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <CardTitle>{name}</CardTitle>
          {integration.accountEmail && (
            <CardDescription className="truncate">{integration.accountEmail}</CardDescription>
          )}
        </div>
        <ConnectionPill connected={integration.connected} />
      </CardHeader>

      <CardContent>
        <div className="rounded-xl bg-muted/60 p-1.5">
          <div className="flex min-h-11 items-center justify-between gap-2 py-1 pr-1 pl-2.5">
            <span className="text-[11px] font-medium tracking-widest text-muted-foreground uppercase">
              {t('settings.integrations.permissions')}
            </span>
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

          <ItemGroup className="gap-1.5">
            {integration.permissions.map((state) => (
              <Item
                key={state.permission}
                role="listitem"
                className="rounded-lg bg-card shadow-xs"
              >
                <ItemMedia className="size-9 rounded-lg bg-muted">
                  <PermissionMark permission={state.permission} className="size-4.5" />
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
            ))}
          </ItemGroup>
        </div>
      </CardContent>
    </Card>
  )
}
