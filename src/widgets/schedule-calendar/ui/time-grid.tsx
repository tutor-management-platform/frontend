import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import type { Lesson } from '@/entities/lesson'
import { LessonCard, lessonEnd, lessonQueryOptions } from '@/entities/lesson'
import { cn } from '@/shared/lib/utils'
import { formatTime, localDateKey, minutesIntoDay, wallClockToInstant } from '@/shared/lib'
import type { LessonDraft } from '../model/draft'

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
  /** A click on a lesson picks it for editing in place. */
  onLessonOpen: (lesson: Lesson) => void
  /** Week view: clicking a day header narrows to that day. */
  onDayOpen?: (dateKey: string) => void
}

export interface DraftProps {
  /** The lesson being created or edited, drawn live where it will land. */
  draft?: LessonDraft | null
  /** Changes with every new draft, so one never slides into the place of another. */
  draftKey?: number
  /** A press on an empty slot pulled up or down starts a new draft there. */
  onSlotDrag?: (dateKey: string, time: string, durationMinutes: number) => void
  onDraftStretch?: (time: string, durationMinutes: number) => void
  /** Dragging the draft's bottom edge changes its length. */
  onDraftResize?: (durationMinutes: number) => void
  /** Dragging the draft itself moves it to another time or day. */
  onDraftMove?: (dateKey: string, time: string) => void
  /** Pressing a lesson and pulling it turns it into the draft being moved. */
  onLessonGrab?: (lesson: Lesson) => void
  /** A move or stretch of the draft has ended. */
  onDraftRelease?: () => void
  onGestureChange?: (active: boolean) => void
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
  draft,
  draftKey,
  onSlotDrag,
  onDraftStretch,
  onDraftResize,
  onDraftMove,
  onLessonGrab,
  onDraftRelease,
  onGestureChange,
}: TimeGridProps & DraftProps) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const scrollRef = useRef<HTMLDivElement>(null)
  const gridRef = useRef<HTMLDivElement>(null)

  // Every gesture works in grid minutes and stays inside the part of the day
  // that is on screen, so a draft can never be pulled out of sight.
  const visibleRange = () => {
    const grid = gridRef.current?.getBoundingClientRect()
    const view = scrollRef.current?.getBoundingClientRect()
    if (!grid || !view) return { from: 0, to: DAY_MINUTES }
    const at = (y: number) => Math.min(DAY_MINUTES, Math.max(0, ((y - grid.top) / HOUR_PX) * 60))
    return { from: snapUp(at(view.top)), to: snapDown(at(view.bottom)) }
  }
  const minutesAt = (clientY: number) => {
    const grid = gridRef.current?.getBoundingClientRect()
    const { from, to } = visibleRange()
    const minutes = grid ? ((clientY - grid.top) / HOUR_PX) * 60 : 0
    return Math.min(to, Math.max(from, minutes))
  }
  const draftStart = draft ? minutesOf(draft.time) : 0
  const resizeDraftTo = (clientY: number) => {
    if (!draft || !onDraftResize) return
    const end = snapUp(minutesAt(clientY))
    onDraftResize(Math.min(DAY_MINUTES - draftStart, Math.max(SLOT_MINUTES, end - draftStart)))
  }

  // Moving is a real drag and drop: the block rides under the pointer where it
  // was grabbed, a ghost marks the slot it will land in, and on release it
  // settles into that slot.
  const overlayRef = useRef<HTMLDivElement>(null)
  const gestureRef = useRef<{ kind: 'move' | 'resize'; grabX: number; grabY: number } | null>(
    null,
  )
  const [gesture, setGesture] = useState<'move' | 'resize' | null>(null)
  const [floating, setFloating] = useState<{ top: number; left: number } | null>(null)
  const moveDraftTo = (clientX: number, clientY: number) => {
    const overlay = overlayRef.current?.getBoundingClientRect()
    const grab = gestureRef.current
    if (!overlay || !grab || !draft || !onDraftMove) return
    const columnWidth = overlay.width / days.length
    const { from, to } = visibleRange()
    const latest = Math.max(from, Math.min(to, DAY_MINUTES) - draft.durationMinutes)
    const top = clamp(
      clientY - overlay.top - grab.grabY,
      (from / 60) * HOUR_PX,
      (latest / 60) * HOUR_PX,
    )
    const left = clamp(clientX - overlay.left - grab.grabX, 0, overlay.width - columnWidth)
    setFloating({ top, left: (left / overlay.width) * 100 })
    const start = Math.round((top / HOUR_PX) * (60 / SLOT_MINUTES)) * SLOT_MINUTES
    onDraftMove(days[Math.round(left / columnWidth)], timeKey(clamp(start, from, latest)))
  }
  const beginGesture = (
    kind: 'move' | 'resize',
    event: React.PointerEvent<HTMLElement>,
    block: Element,
  ) => {
    const rect = block.getBoundingClientRect()
    gestureRef.current = { kind, grabX: event.clientX - rect.left, grabY: event.clientY - rect.top }
    setGesture(kind)
    onGestureChange?.(true)
  }
  const followGesture = (event: React.PointerEvent<HTMLElement>) => {
    if (gestureRef.current?.kind === 'move') moveDraftTo(event.clientX, event.clientY)
    if (gestureRef.current?.kind === 'resize') resizeDraftTo(event.clientY)
  }
  const endGesture = () => {
    if (!gestureRef.current) return
    gestureRef.current = null
    setGesture(null)
    setFloating(null)
    onGestureChange?.(false)
    onDraftRelease?.()
  }
  const pressRef = useRef<{ lesson: Lesson; x: number; y: number } | null>(null)

  // Drag-to-create, Google Calendar style: press on an empty slot, pull down
  // (or up), release to open the form with that time and length. The pointer
  // is captured so the stretch keeps tracking outside the column.
  const dragRef = useRef<{
    dayKey: string
    startMin: number
    originY: number
    started: boolean
  } | null>(null)
  const pressHandledRef = useRef(false)
  const [stretching, setStretching] = useState(false)
  const stretchTo = (clientY: number, drag: { startMin: number }) => {
    const here = Math.min(DAY_MINUTES - SLOT_MINUTES, minutesAt(clientY))
    return here < drag.startMin
      ? { startMin: snapDown(here), endMin: drag.startMin + SLOT_MINUTES }
      : { startMin: drag.startMin, endMin: Math.max(drag.startMin + SLOT_MINUTES, snapUp(here)) }
  }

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
          ref={gridRef}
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
                onPointerDown={(event) => {
                  if (event.button !== 0 || event.pointerType === 'touch') return
                  event.currentTarget.setPointerCapture(event.pointerId)
                  dragRef.current = {
                    dayKey,
                    startMin: snapDown(Math.min(DAY_MINUTES - SLOT_MINUTES, minutesAt(event.clientY))),
                    originY: event.clientY,
                    started: false,
                  }
                }}
                onPointerMove={(event) => {
                  const drag = dragRef.current
                  if (!drag || !onSlotDrag) return
                  if (!drag.started && Math.abs(event.clientY - drag.originY) < 6) return
                  const range = stretchTo(event.clientY, drag)
                  const time = timeKey(range.startMin)
                  if (drag.started) {
                    onDraftStretch?.(time, range.endMin - range.startMin)
                    return
                  }
                  drag.started = true
                  setStretching(true)
                  onSlotDrag(drag.dayKey, time, range.endMin - range.startMin)
                }}
                onPointerUp={() => {
                  const drag = dragRef.current
                  dragRef.current = null
                  if (!drag) return
                  pressHandledRef.current = true
                  if (drag.started) {
                    setStretching(false)
                    onDraftRelease?.()
                    return
                  }
                  // Open after this press's click has fired, or the new popover
                  // would read that click as a press outside and close at once.
                  setTimeout(() => onSlotClick(drag.dayKey, timeKey(drag.startMin)))
                }}
                onPointerCancel={() => {
                  const drag = dragRef.current
                  dragRef.current = null
                  if (!drag?.started) return
                  setStretching(false)
                  onDraftRelease?.()
                }}
                onClick={(event) => {
                  // Mouse presses are handled above; this keeps taps and the keyboard.
                  if (pressHandledRef.current) {
                    pressHandledRef.current = false
                    return
                  }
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

              {segments.map((segment) => {
                const selected = draft?.lessonId === segment.lesson.id
                return (
                  <div
                    key={`${segment.lesson.id}-${segment.startMin}`}
                    className={cn('pointer-events-none absolute px-0.5', selected && 'opacity-0')}
                    style={{
                      top: (segment.startMin / 60) * HOUR_PX + 1,
                      height: Math.max(20, ((segment.endMin - segment.startMin) / 60) * HOUR_PX - 2),
                      left: `${(segment.col / segment.cols) * 100}%`,
                      width: `${100 / segment.cols}%`,
                    }}
                    onPointerEnter={() => {
                      void queryClient.prefetchQuery(lessonQueryOptions(segment.lesson.id))
                    }}
                    onPointerDown={(event) => {
                      if (event.button !== 0 || event.pointerType === 'touch' || !onLessonGrab) return
                      event.preventDefault()
                      pressRef.current = { lesson: segment.lesson, x: event.clientX, y: event.clientY }
                    }}
                    onPointerMove={(event) => {
                      if (gestureRef.current) {
                        followGesture(event)
                        return
                      }
                      const press = pressRef.current
                      if (!press || Math.hypot(event.clientX - press.x, event.clientY - press.y) < 6)
                        return
                      pressRef.current = null
                      event.currentTarget.setPointerCapture(event.pointerId)
                      onLessonGrab?.(press.lesson)
                      beginGesture('move', event, event.currentTarget)
                    }}
                    onPointerUp={() => {
                      pressRef.current = null
                      endGesture()
                    }}
                    onPointerCancel={() => {
                      pressRef.current = null
                      endGesture()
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
                      onOpen={() => onLessonOpen(segment.lesson)}
                      className={
                        selected && !gesture ? 'pointer-events-none' : 'pointer-events-auto'
                      }
                    />
                  </div>
                )
              })}

              {dayKey === todayKey && <NowLine timezone={timezone} locale={locale} />}
            </div>
          ))}

          {/* One layer over all day columns: the draft slides between days
              instead of being re-created in each column. */}
          <div ref={overlayRef} className="pointer-events-none absolute inset-y-0 right-0 left-12">
            <AnimatePresence>
              {floating && draft && days.includes(draft.date) && (
                <motion.div
                  key="ghost"
                  aria-hidden
                  className="absolute z-20 px-0.5"
                  initial={false}
                  animate={placement(draft, days.indexOf(draft.date), days.length)}
                  exit={{ opacity: 0 }}
                  transition={{ type: 'spring', visualDuration: 0.2, bounce: 0 }}
                >
                  <div className="h-full rounded-lg border-2 border-dashed border-primary/50 bg-primary/10" />
                </motion.div>
              )}
            </AnimatePresence>
            <AnimatePresence>
              {draft && days.includes(draft.date) && (
                <DraftBlock
                  key={`draft-${draftKey}`}
                  draft={draft}
                  draftKey={draftKey ?? 0}
                  column={days.indexOf(draft.date)}
                  columns={days.length}
                  locale={locale}
                  floating={floating}
                  tracking={stretching || gesture !== null}
                  interactive={!stretching && Boolean(onDraftResize && onDraftMove)}
                  onBegin={beginGesture}
                  onFollow={followGesture}
                  onEnd={endGesture}
                />
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  )
}

function placement(draft: LessonDraft, column: number, columns: number) {
  const startMin = minutesOf(draft.time)
  return {
    top: (startMin / 60) * HOUR_PX + 1,
    height: Math.max(20, (draft.durationMinutes / 60) * HOUR_PX - 2),
    left: `${(column / columns) * 100}%`,
    width: `${100 / columns}%`,
  }
}

function DraftBlock({
  draft,
  draftKey,
  column,
  columns,
  locale,
  floating,
  tracking,
  interactive,
  onBegin,
  onFollow,
  onEnd,
}: {
  draft: LessonDraft
  draftKey: number
  column: number
  columns: number
  locale: string
  /** Free position under the pointer while it is being moved. */
  floating: { top: number; left: number } | null
  /** Under the pointer: follow it closely instead of easing. */
  tracking: boolean
  interactive: boolean
  onBegin: (
    gesture: 'move' | 'resize',
    event: React.PointerEvent<HTMLElement>,
    block: Element,
  ) => void
  onFollow: (event: React.PointerEvent<HTMLElement>) => void
  onEnd: () => void
}) {
  const { t } = useTranslation()
  const reducedMotion = useReducedMotion() ?? false
  const blockRef = useRef<HTMLDivElement>(null)
  const startMin = minutesOf(draft.time)
  const endMin = startMin + draft.durationMinutes
  const place = placement(draft, column, columns)
  const compact = place.height < 48
  const title =
    draft.title.trim() || t(draft.lessonId ? 'schedule.grid.noTitle' : 'schedule.quick.untitled')
  // Wall-clock minutes formatted in the user's locale, like the lesson cards.
  const format = new Intl.DateTimeFormat(locale, {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'UTC',
  })
  const at = (total: number) => new Date(Date.UTC(2000, 0, 1, 0, total))
  const glide = { type: 'spring', visualDuration: tracking ? 0.12 : 0.3, bounce: 0 } as const

  const begin = (event: React.PointerEvent<HTMLElement>, gesture: 'move' | 'resize') => {
    if (event.button !== 0) return
    // Keep focus in the open form and the press away from the column below.
    event.preventDefault()
    event.stopPropagation()
    event.currentTarget.setPointerCapture(event.pointerId)
    onBegin(gesture, event, blockRef.current ?? event.currentTarget)
  }

  return (
    <motion.div
      ref={blockRef}
      // Tells the current draft apart from one still fading out elsewhere.
      data-lesson-draft={draftKey}
      aria-hidden
      className={cn('absolute px-0.5', floating ? 'z-30' : 'z-10')}
      // An existing lesson turns into the draft in place, without popping in.
      initial={
        draft.lessonId ? false : { opacity: 0, scale: reducedMotion ? 1 : 0.92, ...place }
      }
      animate={{
        opacity: 1,
        scale: floating && !reducedMotion ? 1.03 : 1,
        ...place,
        ...(floating && { top: floating.top, left: `${floating.left}%` }),
      }}
      exit={{ opacity: 0, scale: reducedMotion ? 1 : 0.92 }}
      transition={floating ? { ...glide, top: { duration: 0 }, left: { duration: 0 } } : glide}
    >
      <div
        className={cn(
          'relative flex h-full overflow-hidden rounded-lg bg-primary px-2 text-xs text-primary-foreground shadow-lg shadow-primary/25 transition-shadow',
          compact ? 'items-center gap-1' : 'flex-col py-1',
          tracking && 'shadow-xl shadow-primary/35',
          interactive && 'pointer-events-auto cursor-grab active:cursor-grabbing',
        )}
        onPointerDown={interactive ? (event) => begin(event, 'move') : undefined}
        onPointerMove={interactive ? onFollow : undefined}
        onPointerUp={interactive ? onEnd : undefined}
        onPointerCancel={interactive ? onEnd : undefined}
      >
        <span className="min-w-0 truncate font-medium">{title}</span>
        <span className={cn('tabular-nums opacity-80', compact ? 'shrink-0' : 'truncate')}>
          {compact
            ? format.format(at(startMin))
            : format.formatRange(at(startMin), at(endMin))}
        </span>
        {interactive && (
          <div
            className="group/resize absolute inset-x-0 bottom-0 flex h-3 cursor-ns-resize items-end justify-center pb-0.5"
            onPointerDown={(event) => begin(event, 'resize')}
            onPointerMove={onFollow}
            onPointerUp={onEnd}
            onPointerCancel={onEnd}
          >
            {!compact && (
              <span className="h-1 w-6 rounded-full bg-primary-foreground/50 transition-[width,background-color] group-hover/resize:w-8 group-hover/resize:bg-primary-foreground/80" />
            )}
          </div>
        )}
      </div>
    </motion.div>
  )
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
const minutesOf = (time: string) => {
  const [hours = 0, minutes = 0] = time.split(':').map(Number)
  return hours * 60 + minutes
}
const snapDown = (minutes: number) => Math.floor(minutes / SLOT_MINUTES) * SLOT_MINUTES
const snapUp = (minutes: number) => Math.ceil(minutes / SLOT_MINUTES) * SLOT_MINUTES
const timeKey = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`
