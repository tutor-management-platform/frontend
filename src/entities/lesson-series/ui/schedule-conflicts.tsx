import { CalendarX2Icon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { ScheduleConflictItem } from '@/shared/api'
import { formatDate, formatTime } from '@/shared/lib'
import { Alert, AlertDescription, AlertTitle, Button, Spinner } from '@/shared/ui'

interface ScheduleConflictsProps {
  items: readonly ScheduleConflictItem[]
  /** No date is free, so there is nothing to save without them. */
  allTaken: boolean
  /** What the dialog does: makes a new series or changes a saved one. */
  action: 'create' | 'save'
  timezone: string
  locale: string
  pending: boolean
  onSkip: () => void
}

export function ScheduleConflicts({
  items,
  allTaken,
  action,
  timezone,
  locale,
  pending,
  onSkip,
}: ScheduleConflictsProps) {
  const { t } = useTranslation()
  if (items.length === 0) return null

  return (
    <Alert className="border-warning/30 bg-warning/10">
      <CalendarX2Icon aria-hidden className="text-warning!" />
      <AlertTitle>{t('schedule.conflicts.title', { count: items.length })}</AlertTitle>
      <AlertDescription className="flex flex-col items-start gap-3">
        <ul className="text-foreground flex max-h-30 w-full flex-col gap-0.5 overflow-y-auto tabular-nums">
          {items.map(({ scheduledStart }) => (
            <li key={scheduledStart}>
              {formatDate(scheduledStart, timezone, locale, {
                weekday: 'short',
                day: 'numeric',
                month: 'long',
              })}
              {', '}
              {formatTime(scheduledStart, timezone, locale)}
            </li>
          ))}
        </ul>
        <div>
          {t(allTaken ? 'schedule.conflicts.allTaken' : `schedule.conflicts.${action}.hint`)}
        </div>
        {!allTaken && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="text-foreground max-md:h-11"
            disabled={pending}
            onClick={onSkip}
          >
            {pending && <Spinner data-icon="inline-start" />}
            {t(`schedule.conflicts.${action}.skip`)}
          </Button>
        )}
      </AlertDescription>
    </Alert>
  )
}
