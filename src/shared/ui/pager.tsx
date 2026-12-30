import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from './button'

interface PagerProps {
  /** Counted from 0, as the API does. */
  page: number
  totalPages: number
  onPageChange: (page: number) => void
}

export function Pager({ page, totalPages, onPageChange }: PagerProps) {
  const { t } = useTranslation()
  return (
    <div className="flex items-center justify-between px-2">
      <p className="text-xs text-muted-foreground">
        {t('common.pagination.position', { page: page + 1, total: totalPages })}
      </p>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={page === 0}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeftIcon data-icon="inline-start" />
          {t('common.pagination.previous')}
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={page >= totalPages - 1}
          onClick={() => onPageChange(page + 1)}
        >
          {t('common.pagination.next')}
          <ChevronRightIcon data-icon="inline-end" />
        </Button>
      </div>
    </div>
  )
}
