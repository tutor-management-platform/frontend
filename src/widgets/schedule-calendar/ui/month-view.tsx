import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import type { Lesson } from '@/entities/lesson'
import { LessonCard } from '@/entities/lesson'
import { cn } from '@/shared/lib/utils'
import type { Range } from '@/shared/lib'
import { localDateKey, wallClockToInstant } from '@/shared/lib'
import { dayKeys } from '../model/use-calendar-state'

const VISIBLE_PER_CELL = 3

interface MonthViewProps {
  range: Range
  /** 'YYYY-MM' of the anchored month — days outside it render muted. */
  monthKey: string
  lessons: Lesson[]
  timezone: string
  locale: string
  todayKey: string
  workspaceNames: ReadonlyMap<string, string>
  onDayOpen: (dateKey: string) => void
  onSlotClick: (dateKey: string, time: string) => void
  onLessonOpen: (lessonId: string) => void
}

export function MonthView({
  range,
  monthKey,
  lessons,
  timezone,
  locale,
  todayKey,
  workspaceNames,
  onDayOpen,
  onSlotClick,
  onLessonOpen,
}: MonthViewProps) {
  const { t } = useTranslation()
  const days = useMemo(() => dayKeys(range, 42, timezone), [range, timezone])

  const byDay = useMemo(() => {
    const map = new Map<string, Lesson[]>()
    for (const lesson of lessons) {
      const key = localDateKey(lesson.scheduledStart, timezone)
      const bucket = map.get(key)
      if (bucket) bucket.push(lesson)
      else map.set(key, [lesson])
    }
    return map
  }, [lessons, timezone])

  const weekdayFormat = useMemo(
    () => new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: timezone }),
    [locale, timezone],
  )

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div aria-hidden className="grid shrink-0 grid-cols-7 border-b">
        {days.slice(0, 7).map((dayKey) => {
          const noon = wallClockToInstant(dayKey, '12:00', timezone)
          return (
            <span
              key={dayKey}
              className="py-2 text-center text-[11px] uppercase tracking-widest text-muted-foreground"
            >
              {noon ? weekdayFormat.format(noon) : ''}
            </span>
          )
        })}
      </div>

      {/* Rows never shrink below 6rem: on short viewports the grid scrolls
          instead of letting cell content bleed into the next row. */}
      <div className="grid min-h-0 flex-1 grid-cols-7 grid-rows-[repeat(6,minmax(7rem,1fr))] overflow-y-auto">
        {days.map((dayKey) => {
          const inMonth = dayKey.startsWith(monthKey)
          const isToday = dayKey === todayKey
          const dayLessons = byDay.get(dayKey) ?? []
          const overflow = dayLessons.length - VISIBLE_PER_CELL
          return (
            <div
              key={dayKey}
              className={cn(
                'relative flex min-h-24 flex-col gap-0.5 border-r border-b p-1 last:border-r-0 nth-[7n]:border-r-0',
                !inMonth && 'bg-muted/30',
              )}
            >
              <button
                type="button"
                aria-label={dayKey}
                onClick={() => onSlotClick(dayKey, '12:00')}
                className="absolute inset-0 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
              />
              <button
                type="button"
                onClick={() => onDayOpen(dayKey)}
                className={cn(
                  'relative z-10 flex size-6 items-center justify-center self-start rounded-full text-xs tabular-nums outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring',
                  isToday && 'bg-primary font-medium text-primary-foreground hover:bg-primary/90',
                  !inMonth && 'text-muted-foreground',
                )}
              >
                {Number(dayKey.slice(8))}
              </button>

              {dayLessons.slice(0, VISIBLE_PER_CELL).map((lesson) => (
                <LessonCard
                  key={lesson.id}
                  variant="row"
                  lesson={lesson}
                  workspaceName={
                    lesson.workspaceId ? workspaceNames.get(lesson.workspaceId) : undefined
                  }
                  timezone={timezone}
                  locale={locale}
                  onOpen={() => onLessonOpen(lesson.id)}
                  className={cn('relative z-10', !inMonth && 'opacity-60')}
                />
              ))}

              {overflow > 0 && (
                <button
                  type="button"
                  onClick={() => onDayOpen(dayKey)}
                  className="relative z-10 self-start rounded-md px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {t('schedule.grid.more', { count: overflow })}
                </button>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
