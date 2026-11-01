import { useMemo, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import type { Lesson } from '@/entities/lesson'
import { cn } from '@/shared/lib/utils'
import type { Range } from '@/shared/lib'
import { wallClockToInstant } from '@/shared/lib'
import { dayKeys } from '../model/use-calendar-state'
import type { DraftProps } from './time-grid'
import { TimeGrid } from './time-grid'

interface WeekViewProps extends DraftProps {
  range: Range
  lessons: Lesson[]
  timezone: string
  locale: string
  todayKey: string
  workspaceNames: ReadonlyMap<string, string>
  onSlotClick: (dateKey: string, time: string) => void
  onLessonOpen: (lesson: Lesson) => void
  onDayOpen: (dateKey: string) => void
  /** Crossing the week edge with a swipe moves the whole period. */
  onShiftWeek: (direction: 1 | -1) => void
}

export function WeekView({
  range,
  lessons,
  timezone,
  locale,
  todayKey,
  workspaceNames,
  onSlotClick,
  onLessonOpen,
  onDayOpen,
  onShiftWeek,
  ...draftProps
}: WeekViewProps) {
  const reducedMotion = useReducedMotion() ?? false
  const days = useMemo(() => dayKeys(range, 7, timezone), [range, timezone])
  // Mobile keeps the week's data but shows one day at a time.
  const [mobileDay, setMobileDay] = useState(() =>
    days.includes(todayKey) ? todayKey : days[0],
  )
  const activeMobileDay = days.includes(mobileDay) ? mobileDay : (days.includes(todayKey) ? todayKey : days[0])

  const weekdayFormat = useMemo(
    () => new Intl.DateTimeFormat(locale, { weekday: 'narrow', timeZone: timezone }),
    [locale, timezone],
  )

  const swipeDay = (direction: 1 | -1) => {
    const index = days.indexOf(activeMobileDay) + direction
    if (index < 0 || index >= days.length) {
      onShiftWeek(direction)
    } else {
      setMobileDay(days[index])
    }
  }

  return (
    <>
      {/* ≥768px: the full 7-column week */}
      <div className="hidden h-full md:block">
        <TimeGrid
          days={days}
          lessons={lessons}
          timezone={timezone}
          locale={locale}
          todayKey={todayKey}
          workspaceNames={workspaceNames}
          onSlotClick={onSlotClick}
          {...draftProps}
            onLessonOpen={onLessonOpen}
          onDayOpen={onDayOpen}
        />
      </div>

      {/* <768px: day strip + one swipeable day (SCHEDULE.md §5.2) */}
      <div className="flex h-full min-h-0 flex-col md:hidden">
        <div className="grid shrink-0 grid-cols-7 gap-1 border-b p-2">
          {days.map((dayKey) => {
            const noon = wallClockToInstant(dayKey, '12:00', timezone)
            const active = dayKey === activeMobileDay
            return (
              <button
                key={dayKey}
                type="button"
                aria-pressed={active}
                onClick={() => setMobileDay(dayKey)}
                className={cn(
                  'flex min-h-11 flex-col items-center justify-center rounded-full py-1 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  active ? 'bg-primary text-primary-foreground' : 'hover:bg-muted/60',
                  !active && dayKey === todayKey && 'text-primary',
                )}
              >
                <span className="uppercase opacity-70">
                  {noon ? weekdayFormat.format(noon) : ''}
                </span>
                <span className="font-medium tabular-nums">{Number(dayKey.slice(8))}</span>
              </button>
            )
          })}
        </div>
        <motion.div
          key={activeMobileDay}
          className="min-h-0 flex-1"
          initial={{ opacity: 0, x: reducedMotion ? 0 : 16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ type: 'spring', visualDuration: 0.3, bounce: 0 }}
          drag={reducedMotion ? false : 'x'}
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.15}
          onDragEnd={(_, info) => {
            if (info.offset.x < -56 || info.velocity.x < -400) swipeDay(1)
            else if (info.offset.x > 56 || info.velocity.x > 400) swipeDay(-1)
          }}
        >
          <TimeGrid
            days={[activeMobileDay]}
            lessons={lessons}
            timezone={timezone}
            locale={locale}
            todayKey={todayKey}
            workspaceNames={workspaceNames}
            onSlotClick={onSlotClick}
            {...draftProps}
            onLessonOpen={onLessonOpen}
          />
        </motion.div>
      </div>
    </>
  )
}
