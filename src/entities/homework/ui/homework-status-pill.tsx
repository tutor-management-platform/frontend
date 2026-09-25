import { useTranslation } from 'react-i18next'

import { cn } from '@/shared/lib/utils'
import { Badge } from '@/shared/ui'
import type { HomeworkStatus } from '../model/types'

// One look per status wherever homework renders (table row, mobile card, future
// screens). Green once it is done, accent while it is being worked on, muted
// until the student starts.
const TONE: Record<HomeworkStatus, string> = {
  TODO: 'bg-muted text-muted-foreground',
  IN_PROGRESS: 'bg-primary/10 text-primary',
  COMPLETED: 'bg-success/10 text-success',
}

export function HomeworkStatusPill({
  status,
  className,
}: {
  status: HomeworkStatus
  className?: string
}) {
  const { t } = useTranslation()

  return (
    <Badge variant="secondary" className={cn('rounded-full border-transparent', TONE[status], className)}>
      {t(`homeworks.status.${status}`)}
    </Badge>
  )
}
