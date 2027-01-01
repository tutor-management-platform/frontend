import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import type { DashboardLesson } from '@/entities/dashboard'
import { segmentsForDay } from '@/entities/lesson'
import {
  firstDayOfWeek,
  formatDate,
  localDateKey,
  minutesIntoDay,
  visibleRange,
} from '@/shared/lib'
import { cn } from '@/shared/lib/utils'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui'
import { hourRange, MINUTE, rowLinkClass, titleLinkClass, useDuration } from '../lib'
import { HourLabels, HourTrack } from './hour-track'

const DAY = 24 * 60 * MINUTE
// The day, its hours and how long it is: every row and the scale line up on this.
const COLUMNS = 'grid grid-cols-[4rem_minmax(0,1fr)_5.5rem] items-center gap-3 px-2'

interface WeekCardProps {
  lessons: readonly DashboardLesson[]
  now: Date
  timezone: string
  locale: string
}

/** Seven days on one scale of hours, so the free time shows as well as the taught. */
export function WeekCard({ lessons, now, timezone, locale }: WeekCardProps) {
  const { t } = useTranslation()
  const duration = useDuration()
  const today = localDateKey(now, timezone)
  const weekStart = Date.parse(visibleRange('week', now, timezone, firstDayOfWeek(locale)).from)

  const held = lessons.filter(({ status }) => status !== 'CANCELLED')
  const days = Array.from({ length: 7 }, (_, index) => {
    // Noon stays on its own date when the clocks change.
    const date = new Date(weekStart + (index + 0.5) * DAY)
    const key = localDateKey(date, timezone)
    const segments = segmentsForDay(held, key, timezone)
    const minutes = segments.reduce((sum, { startMin, endMin }) => sum + endMin - startMin, 0)
    return { date, key, segments, minutes }
  })
  const week = days.flatMap(({ segments }) => segments)
  const hours = hourRange(week)
  const count = new Set(week.map(({ lesson }) => lesson.id)).size
  const total = days.reduce((sum, { minutes }) => sum + minutes, 0)

  return (
    <Card className="@container h-full">
      <CardHeader>
        <CardTitle>
          <h2>
            <Link to="/schedule" search={{ view: 'week' }} className={titleLinkClass}>
              {t('overview.week.title')}
            </Link>
          </h2>
        </CardTitle>
        <CardDescription className="tabular-nums">
          {count > 0
            ? t('overview.week.lessons', { count, duration: duration(total) })
            : t('overview.week.empty')}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-2 px-2">
        <ul className="flex flex-1 flex-col justify-between">
          {days.map(({ date, key, segments, minutes }) => (
            <li key={key}>
              <Link
                to="/schedule"
                search={{ view: 'day', date: key }}
                aria-current={key === today ? 'date' : undefined}
                className={cn(
                  COLUMNS,
                  rowLinkClass,
                  'text-muted-foreground py-2 max-md:min-h-11',
                  key === today && 'bg-primary/10 text-foreground hover:bg-primary/15 font-medium',
                )}
              >
                <span className="flex justify-between gap-1 tabular-nums">
                  <span>{formatDate(date, timezone, locale, { weekday: 'short' })}</span>
                  <span>{formatDate(date, timezone, locale, { day: 'numeric' })}</span>
                </span>
                <HourTrack
                  segments={segments}
                  hours={hours}
                  now={now}
                  nowMinutes={key === today ? minutesIntoDay(now, timezone) : undefined}
                  className="h-5 rounded-sm"
                />
                <span className="text-right text-xs tabular-nums">
                  {minutes > 0 ? duration(minutes) : t('overview.week.free')}
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <div className={COLUMNS}>
          <HourLabels hours={hours} locale={locale} className="col-start-2" />
        </div>
      </CardContent>
    </Card>
  )
}
