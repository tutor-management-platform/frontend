import { useTranslation } from 'react-i18next'
import { cn } from '@/shared/lib/utils'
import { Badge } from '@/shared/ui'
import type { WorkspaceStatus } from '../model/types'

// Domain-status badge: one look for a workspace's status wherever it renders
// (list, detail, future screens). Green pill for active, muted for archived.
export function WorkspaceStatusPill({
  status,
  className,
}: {
  status: WorkspaceStatus
  className?: string
}) {
  const { t } = useTranslation()
  return (
    <Badge
      variant="secondary"
      className={cn(
        'rounded-full border-transparent',
        status === 'ACTIVE' ? 'bg-success/10 text-success' : 'bg-muted text-muted-foreground',
        className,
      )}
    >
      {t(`workspaces.status.${status}`)}
    </Badge>
  )
}
