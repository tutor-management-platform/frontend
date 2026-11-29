import { useTranslation } from 'react-i18next'
import { RefreshCwIcon } from 'lucide-react'
import { Button } from '@/shared/ui'

export function LoadError({ onRetry }: { onRetry: () => void }) {
  const { t } = useTranslation()
  return (
    <div role="alert" className="flex flex-col items-center justify-center gap-3 p-10 text-center">
      <p className="text-sm text-muted-foreground">{t('finances.loadError')}</p>
      <Button variant="outline" onClick={onRetry}>
        <RefreshCwIcon data-icon="inline-start" />
        {t('common.retry')}
      </Button>
    </div>
  )
}
