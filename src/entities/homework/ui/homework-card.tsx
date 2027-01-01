import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { CalendarClockIcon } from 'lucide-react'

import { Card } from '@/shared/ui'
import { formatDeadline } from '../model/deadline'
import type { HomeworkSummary } from '../model/types'
import { HomeworkOpenLink } from './homework-open-link'
import { HomeworkStatusPill } from './homework-status-pill'

interface HomeworkCardProps {
  homework: HomeworkSummary
  timezone: string
  /** The workspace of the homework; left out where every row shares it. */
  workspaceName?: string
  actions?: ReactNode
  /** Replaces the homework status, e.g. with the student's own progress. */
  status?: ReactNode
}

// Mobile face of a homework row: the table collapses to these below `sm`
// (DESIGN.md §5.1) so nothing hides behind a horizontal scroll.
export function HomeworkCard({ homework, timezone, workspaceName, actions, status }: HomeworkCardProps) {
  const { t, i18n } = useTranslation()

  const dueDate = homework.dueDate
    ? formatDeadline(homework.dueDate, timezone, i18n.language)
    : t('homeworks.table.noDueDate')

  return (
    <Card className="relative flex flex-col gap-3 p-4 transition-colors hover:bg-muted/30">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <HomeworkOpenLink homeworkId={homework.id} title={homework.title} />
          {workspaceName && (
            <p className="truncate text-sm text-muted-foreground">{workspaceName}</p>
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
