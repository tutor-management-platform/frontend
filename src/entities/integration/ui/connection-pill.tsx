import { useTranslation } from 'react-i18next'
import { cn } from '@/shared/lib/utils'
import { Badge } from '@/shared/ui'

export function ConnectionPill({ connected }: { connected: boolean }) {
  const { t } = useTranslation()
  return (
    <Badge
      variant="secondary"
      className={cn(
        'rounded-full border-transparent',
        connected ? 'bg-success/10 text-success' : 'bg-muted text-muted-foreground',
      )}
    >
      {connected ? t('integrations.status.connected') : t('integrations.status.notConnected')}
    </Badge>
  )
}
