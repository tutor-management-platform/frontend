import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { Lesson } from '@/entities/lesson'
import { LessonCard, lessonEnd } from '@/entities/lesson'
import { cn } from '@/shared/lib/utils'
import { formatTime, localDateKey, minutesIntoDay, wallClockToInstant } from '@/shared/lib'

export const HOUR_PX = 56
const DAY_MINUTES = 24 * 60
const DEFAULT_SCROLL_HOUR = 7
const SLOT_MINUTES = 15

interface Segment {
  lesson: Lesson
  startMin: number
  endMin: number
  col: number
  cols: number
}

// One lesson can produce segments in two adjacent local days (23:30 + 60min).
function segmentsForDay(lessons: Lesson[], dayKey: string, timezone: string): Segment[] {
  const segments: Segment[] = []
  for (const lesson of lessons) {
    const end = lessonEnd(lesson)
    const startsHere = localDateKey(lesson.scheduledStart, timezone) === dayKey
    // end is exclusive: a lesson ending exactly at midnight belongs to the
    // previous day only.
    const lastInstant = new Date(end.getTime() - 1)
    const endsHere = localDateKey(lastInstant, timezone) === dayKey
    if (!startsHere && !endsHere) continue
    segments.push({
      lesson,
      startMin: startsHere ? minutesIntoDay(lesson.scheduledStart, timezone) : 0,
      endMin: endsHere ? minutesIntoDay(lastInstant, timezone) + 1 : DAY_MINUTES,
      col: 0,
      cols: 1,
    })
  }
  return layoutColumns(segments)
}

// Greedy interval-graph coloring: overlapping lessons split the width, a
// lesson takes the first free column inside its overlap cluster.
function layoutColumns(segments: Segment[]): Segment[] {
  const sorted = [...segments].sort((a, b) => a.startMin - b.startMin || b.endMin - a.endMin)
  const done: Segment[] = []
  let cluster: Segment[] = []
  let clusterEnd = -1

  const flush = () => {
    const cols = Math.max(...cluster.map((segment) => segment.col)) + 1
    for (const segment of cluster) segment.cols = cols
    done.push(...cluster)
    cluster = []
  }

  for (const segment of sorted) {
    if (cluster.length > 0 && segment.startMin >= clusterEnd) flush()
    const used = new Set(
      cluster.filter((other) => other.endMin > segment.startMin).map((other) => other.col),
    )
    let col = 0
    while (used.has(col)) col += 1
    segment.col = col
    cluster.push(segment)
    clusterEnd = Math.max(clusterEnd, segment.endMin)
  }
  if (cluster.length > 0) flush()
  return done
}

function NowLine({ timezone, locale }: { timezone: string; locale: string }) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(id)
  }, [])
  const top = (minutesIntoDay(now, timezone) / 60) * HOUR_PX
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 z-20" style={{ top }}>
      {/* Children center on the 1px rule via top-0 -translate-y-1/2. */}
      <div className="relative border-t border-primary">
        <span className="absolute -top-px -left-1 size-1.5 -translate-y-1/2 rounded-full bg-primary" />
        <span className="absolute -top-px right-1 -translate-y-1/2 rounded-full bg-primary px-1.5 py-px text-[10px] font-medium text-primary-foreground tabular-nums">
          {formatTime(now, timezone, locale)}
        </span>
      </div>
    </div>
  )
}

export interface TimeGridProps {
  /** Local date keys of the rendered columns, left to right. */
  days: string[]
  lessons: Lesson[]
  timezone: string
  locale: string
  todayKey: string
  workspaceNames: ReadonlyMap<string, string>
  onSlotClick: (dateKey: string, time: string) => void
  onLessonOpen: (lessonId: string) => void
  /** Week view: clicking a day header narrows to that day. */
  onDayOpen?: (dateKey: string) => void
}

export function TimeGrid({
  days,
  lessons,
  timezone,
  locale,
  todayKey,
  workspaceNames,
  onSlotClick,
  onLessonOpen,
  onDayOpen,
}: TimeGridProps) {
  const { t } = useTranslation()
  const scrollRef = useRef<HTMLDivElement>(null)

  const byDay = useMemo(
    () => days.map((dayKey) => ({ dayKey, segments: segmentsForDay(lessons, dayKey, timezone) })),
    [days, lessons, timezone],
  )

  // Hour tick labels use an arbitrary date — only the hour matters.
  const hourLabels = useMemo(() => {
    const format = new Intl.DateTimeFormat(locale, { hour: 'numeric' })
    return Array.from({ length: 24 }, (_, hour) => format.format(new Date(2026, 0, 1, hour)))
  }, [locale])

  const weekdayFormat = useMemo(
    () => new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: timezone }),
    [locale, timezone],
  )

  // Default viewport starts at 07:00; if the earliest lesson is before that,
  // scroll so it is visible (SCHEDULE.md §5.1). Runs on period change only —
  // not on every refetch — so segments travel via a ref, not a dependency.
  const byDayRef = useRef(byDay)
  useEffect(() => {
    byDayRef.current = byDay
  })
  const daysKey = days.join()
  useEffect(() => {
    const firstStart = Math.min(
      DEFAULT_SCROLL_HOUR * 60,
      ...byDayRef.current.flatMap(({ segments }) => segments.map((segment) => segment.startMin)),
    )
    // scrollTo is missing from jsdom — optional call keeps tests running.
    scrollRef.current?.scrollTo?.({ top: Math.max(0, (firstStart / 60) * HOUR_PX - 8) })
  }, [daysKey])

  return (
    <div className="flex h-full min-h-0 flex-col">
      {(days.length > 1 || onDayOpen) && (
        <div className="grid shrink-0 border-b" style={{ gridTemplateColumns: `3rem repeat(${days.length}, 1fr)` }}>
          <span />
          {days.map((dayKey) => {
            // Noon of that local day — formats to the right weekday in any zone.
            const noon = wallClockToInstant(dayKey, '12:00', timezone) ?? new Date(`${dayKey}T12:00:00Z`)
            const isToday = dayKey === todayKey
            const label = (
              <>
                <span className="text-[11px] uppercase tracking-widest text-muted-foreground">
                  {weekdayFormat.format(noon)}
                </span>
                <span
                  className={cn(
                    'flex size-7 items-center justify-center rounded-full text-sm font-medium tabular-nums',
                    isToday && 'bg-primary text-primary-foreground',
                  )}
                >
                  {Number(dayKey.slice(8))}
                </span>
              </>
            )
            return onDayOpen ? (
              <button
                key={dayKey}
                type="button"
                onClick={() => onDayOpen(dayKey)}
                className="flex items-center justify-center gap-1.5 rounded-md py-2 outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring"
              >
                {label}
              </button>
            ) : (
              <div key={dayKey} className="flex items-center justify-center gap-1.5 py-2">
                {label}
              </div>
            )
          })}
        </div>
      )}

      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div
          className="relative grid"
          style={{
            gridTemplateColumns: `3rem repeat(${days.length}, 1fr)`,
            height: 24 * HOUR_PX,
          }}
        >
          {/* hour gutter */}
          <div aria-hidden className="relative border-r">
            {hourLabels.map((label, hour) =>
              hour === 0 ? null : (
                <span
                  key={label}
                  className="absolute right-2 -translate-y-1/2 text-[11px] text-muted-foreground tabular-nums"
                  style={{ top: hour * HOUR_PX }}
                >
                  {label}
                </span>
              ),
            )}
          </div>

          {byDay.map(({ dayKey, segments }) => (
            <div
              key={dayKey}
              className={cn(
                'relative border-r last:border-r-0',
                dayKey === todayKey && days.length > 1 && 'bg-primary/[0.03]',
              )}
            >
              {/* hour lines */}
              {hourLabels.map((label, hour) =>
                hour === 0 ? null : (
                  <div
                    aria-hidden
                    key={label}
                    className="absolute inset-x-0 border-t"
                    style={{ top: hour * HOUR_PX }}
                  />
                ),
              )}

              {/* whole column is one target: click position picks the slot */}
              <button
                type="button"
                aria-label={t('schedule.empty.cta')}
                className="absolute inset-0 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                onClick={(event) => {
                  const rect = event.currentTarget.getBoundingClientRect()
                  const clickedMinutes =
                    event.clientY <= rect.top
                      ? 12 * 60 // keyboard activation has no pointer position
                      : ((event.clientY - rect.top) / HOUR_PX) * 60
                  const snapped = Math.floor(clickedMinutes / SLOT_MINUTES) * SLOT_MINUTES
                  const hours = String(Math.floor(snapped / 60)).padStart(2, '0')
                  const minutes = String(snapped % 60).padStart(2, '0')
                  onSlotClick(dayKey, `${hours}:${minutes}`)
                }}
              />

              {segments.map((segment) => (
                <div
                  key={`${segment.lesson.id}-${segment.startMin}`}
                  className="pointer-events-none absolute px-0.5"
                  style={{
                    top: (segment.startMin / 60) * HOUR_PX + 1,
                    height: Math.max(20, ((segment.endMin - segment.startMin) / 60) * HOUR_PX - 2),
                    left: `${(segment.col / segment.cols) * 100}%`,
                    width: `${100 / segment.cols}%`,
                  }}
                >
                  <LessonCard
                    lesson={segment.lesson}
                    dense={((segment.endMin - segment.startMin) / 60) * HOUR_PX < 48}
                    workspaceName={
                      segment.lesson.workspaceId
                        ? workspaceNames.get(segment.lesson.workspaceId)
                        : undefined
                    }
                    timezone={timezone}
                    locale={locale}
                    onOpen={() => onLessonOpen(segment.lesson.id)}
                    className="pointer-events-auto"
                  />
                </div>
              ))}

              {dayKey === todayKey && <NowLine timezone={timezone} locale={locale} />}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
