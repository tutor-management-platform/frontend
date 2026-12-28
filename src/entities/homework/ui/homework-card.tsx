import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { CalendarClockIcon } from 'lucide-react'

import { Card } from '@/shared/ui'
import { useTimezone } from '@/entities/user'
import { formatDeadline } from '../model/deadline'
import type { Homework } from '../model/types'
import { HomeworkOpenButton } from './homework-open-button'
import { HomeworkStatusPill } from './homework-status-pill'

interface HomeworkCardProps {
  homework: Homework
  onOpen: () => void
  actions?: ReactNode
  /** Replaces the homework status, e.g. with the student's own progress. */
  status?: ReactNode
}

// Mobile face of a homework row: the table collapses to these below `sm`
// (DESIGN.md §5.1) so nothing hides behind a horizontal scroll.
export function HomeworkCard({ homework, onOpen, actions, status }: HomeworkCardProps) {
  const { t, i18n } = useTranslation()
  const timezone = useTimezone()

  const dueDate = homework.dueDate
    ? formatDeadline(homework.dueDate, timezone, i18n.language)
    : t('homeworks.table.noDueDate')

  return (
    <Card className="relative flex flex-col gap-3 p-4 transition-colors hover:bg-muted/30">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <HomeworkOpenButton title={homework.title} onOpen={onOpen} />
          {homework.description && (
            <p className="line-clamp-2 text-sm text-muted-foreground">{homework.description}</p>
          )}
        </div>
        {actions && <div className="relative z-10 shrink-0">{actions}</div>}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {status ?? <HomeworkStatusPill status={homework.status} />}
        <span className="flex items-center gap-1.5 text-xs tabular-nums text-muted-foreground">
          <CalendarClockIcon aria-hidden className="size-3.5" />
          {dueDate}
        </span>
      </div>
    </Card>
  )
}
