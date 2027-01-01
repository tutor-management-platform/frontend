import { Link } from '@tanstack/react-router'
import { CalendarIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { DashboardLesson } from '@/entities/dashboard'
import { lessonMoment, segmentsForDay } from '@/entities/lesson'
import { formatDate, formatTime, localDateKey, minutesIntoDay } from '@/shared/lib'
import { cn } from '@/shared/lib/utils'
import {
  Card,
  CardContent,
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/shared/ui'
import { hourRange, rowLinkClass } from '../lib'
import { HourLabels, HourTrack } from './hour-track'
import { NearestLesson } from './nearest-lesson'

interface DayCardProps {
  lessons: readonly DashboardLesson[]
  /** The lesson going on, or else the nearest one ahead. */
  lesson?: DashboardLesson
  now: Date
  timezone: string
  locale: string
}

/** The nearest lesson set large, then its whole day in order and to scale. */
export function DayCard({ lessons, lesson, now, timezone, locale }: DayCardProps) {
  const { t } = useTranslation()
  const today = localDateKey(now, timezone)
  // Once today is over, or free, the card moves on to the next day with a lesson in it.
  const dayKey =
    lesson && lessonMoment(lesson, now) === 'ahead'
      ? localDateKey(lesson.scheduledStart, timezone)
      : today
  const isToday = dayKey === today

  const day = segmentsForDay(lessons, dayKey, timezone)
  const held = day.filter((segment) => segment.lesson.status !== 'CANCELLED')
  const hours = hourRange(held)
  const dayName = formatDate(isToday ? now : (lesson?.scheduledStart ?? now), timezone, locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })

  if (day.length === 0) {
    return (
      <Card>
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <CalendarIcon />
            </EmptyMedia>
            <EmptyTitle>{t('overview.nothingAhead.title')}</EmptyTitle>
            <EmptyDescription>{t('overview.nothingAhead.description')}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      </Card>
    )
  }

  return (
    <Card className="@container">
      <CardContent className="flex flex-col gap-6">
        <div className="grid gap-x-8 gap-y-5 @3xl:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
          {lesson ? (
            <NearestLesson lesson={lesson} now={now} timezone={timezone} locale={locale} />
          ) : (
            <h2 className="text-2xl font-semibold tracking-tight text-balance md:text-3xl">
              {t('overview.nothingAhead.title')}
            </h2>
          )}
          <div className="-mx-2 flex flex-col gap-1">
            {!isToday && (
              <p className="text-muted-foreground px-2 text-xs first-letter:uppercase">{dayName}</p>
            )}
            <ol aria-label={dayName} className="flex flex-col gap-0.5">
              {day.map(({ lesson: entry }) => (
                <AgendaRow
                  key={entry.id}
                  lesson={entry}
                  dayKey={dayKey}
                  now={now}
                  timezone={timezone}
                  locale={locale}
                />
              ))}
            </ol>
          </div>
        </div>
        <div className={cn('flex flex-col gap-3', isToday && 'pt-5')}>
          <HourTrack
            segments={held}
            hours={hours}
            now={now}
            nowMinutes={isToday ? minutesIntoDay(now, timezone) : undefined}
            nowLabel={formatTime(now, timezone, locale)}
          />
          <HourLabels hours={hours} locale={locale} />
        </div>
      </CardContent>
    </Card>
  )
}

interface AgendaRowProps {
  lesson: DashboardLesson
  dayKey: string
  now: Date
  timezone: string
  locale: string
}

function AgendaRow({ lesson, dayKey, now, timezone, locale }: AgendaRowProps) {
  const { t } = useTranslation()
  const moment = lessonMoment(lesson, now)

  return (
    <li>
      <Link
        to="/schedule"
        search={{ view: 'day', date: dayKey, lesson: lesson.id }}
        aria-current={moment === 'now' ? 'time' : undefined}
        className={cn(
          rowLinkClass,
          'flex items-center gap-3 px-2 py-1.5 max-md:min-h-11',
          moment === 'now' && 'bg-primary/10 hover:bg-primary/15',
          (moment === 'past' || moment === 'cancelled') && 'text-muted-foreground',
        )}
      >
        <span className="min-w-16 shrink-0 whitespace-nowrap tabular-nums">
          {formatTime(lesson.scheduledStart, timezone, locale)}
        </span>
        <span
          className={cn(
            'min-w-0 flex-1 truncate',
            (moment === 'now' || moment === 'ahead') && 'font-medium',
            moment === 'cancelled' && 'line-through',
          )}
        >
          {lesson.title ?? t('schedule.grid.noTitle')}
        </span>
        {moment === 'cancelled' && <span className="text-xs">{t('schedule.grid.cancelled')}</span>}
      </Link>
    </li>
  )
}
