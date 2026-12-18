import { useTranslation } from 'react-i18next'

import { cn } from '@/shared/lib/utils'
import { Badge } from '@/shared/ui'
import type { SubmissionState } from '../model/types'

// Overdue is the only red: it is the one state that asks for action now.
// Handed-in work turns green, a late hand-in amber, unstarted work stays muted.
const TONE: Record<SubmissionState, string> = {
  TODO: 'bg-muted text-muted-foreground',
  DRAFT: 'bg-primary/10 text-primary',
  OVERDUE: 'bg-destructive/10 text-destructive',
  SUBMITTED: 'bg-success/10 text-success',
  LATE: 'bg-warning/10 text-warning',
  REVIEWED: 'bg-success/10 text-success',
}

interface SubmissionStatePillProps {
  state: SubmissionState
  grade?: number
  className?: string
}

export function SubmissionStatePill({ state, grade, className }: SubmissionStatePillProps) {
  const { t } = useTranslation()
  const label =
    state === 'REVIEWED' && grade !== undefined
      ? t('submission.state.graded', { grade })
      : t(`submission.state.${state}`)

  return (
    <Badge variant="secondary" className={cn('rounded-full border-transparent', TONE[state], className)}>
      {label}
    </Badge>
  )
}
