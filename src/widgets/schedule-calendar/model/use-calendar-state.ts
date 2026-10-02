import { useCallback, useMemo, useState } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { useTimezone, useUserLocale } from '@/entities/user'
import type { CalendarView, Range, WeekStart } from '@/shared/lib'
import {
  firstDayOfWeek,
  localDateKey,
  shiftAnchor,
  visibleRange,
  wallClockToInstant,
} from '@/shared/lib'

// Matches the route's validateSearch schema (routes/_authenticated/_workspace/schedule.tsx).
interface ScheduleSearch {
  view?: CalendarView
  date?: string
  workspaceId?: string
  lesson?: string
}

export interface CalendarState {
  view: CalendarView
  /** Local 'YYYY-MM-DD' the view is centered on. */
  dateKey: string
  todayKey: string
  anchor: Date
  range: Range
  workspaceId?: string
  /** Lesson whose details are open, if any. */
  lessonId?: string
  timezone: string
  locale: string
  weekStartsOn: WeekStart
  /** Which way the last navigation went — drives the grid slide direction. */
  direction: 1 | -1
  setView: (view: CalendarView) => void
  /** Jump to a specific local day (month "+N more" → day view). */
  openDay: (dateKey: string) => void
  goToday: () => void
  shift: (direction: 1 | -1) => void
  /** The range one step away — prefetched on arrow hover. */
  peekRange: (direction: 1 | -1) => Range
  setWorkspaceId: (workspaceId?: string) => void
  setLessonId: (lessonId?: string) => void
}

// view / date / workspaceId / lesson live in the URL (validateSearch on the route):
// a link to a specific week opens that week, F5 keeps the view.
export function useCalendarState(): CalendarState {
  // strict: false keeps the widget usable under any router that mounts it
  // (the route's validateSearch already guaranteed the shape).
  const search = useSearch({ strict: false }) as ScheduleSearch
  const navigate = useNavigate()
  const timezone = useTimezone()
  const locale = useUserLocale()
  const weekStartsOn = firstDayOfWeek(locale)
  const [direction, setDirection] = useState<1 | -1>(1)

  // "Today" is fixed per mount — good enough for a tab that is re-entered
  // far more often than it stays open across midnight.
  const [now] = useState(() => new Date())
  const view = search.view ?? 'week'
  const todayKey = localDateKey(now, timezone)
  const dateKey = search.date ?? todayKey

  // Noon dodges DST edges: every local day has a 12:00 even when midnight
  // doesn't exist in the zone.
  const anchor = useMemo(
    () => wallClockToInstant(dateKey, '12:00', timezone) ?? now,
    [dateKey, timezone, now],
  )

  const range = useMemo(
    () => visibleRange(view, anchor, timezone, weekStartsOn),
    [view, anchor, timezone, weekStartsOn],
  )

  const setView = useCallback(
    (nextView: CalendarView) => {
      void navigate({ to: '/schedule', search: (prev: ScheduleSearch) => ({ ...prev, view: nextView }) })
    },
    [navigate],
  )

  const openDay = useCallback(
    (nextDateKey: string) => {
      void navigate({
        to: '/schedule',
        search: (prev: ScheduleSearch): ScheduleSearch => ({ ...prev, view: 'day', date: nextDateKey }),
      })
    },
    [navigate],
  )

  const goToday = useCallback(() => {
    setDirection(-1)
    void navigate({ to: '/schedule', search: (prev: ScheduleSearch) => ({ ...prev, date: undefined }) })
  }, [navigate])

  const shift = useCallback(
    (dir: 1 | -1) => {
      setDirection(dir)
      const nextKey = localDateKey(shiftAnchor(view, anchor, dir, timezone), timezone)
      void navigate({ to: '/schedule', search: (prev: ScheduleSearch) => ({ ...prev, date: nextKey }) })
    },
    [navigate, view, anchor, timezone],
  )

  const peekRange = useCallback(
    (dir: 1 | -1) => visibleRange(view, shiftAnchor(view, anchor, dir, timezone), timezone, weekStartsOn),
    [view, anchor, timezone, weekStartsOn],
  )

  const setWorkspaceId = useCallback(
    (workspaceId?: string) => {
      void navigate({ to: '/schedule', search: (prev: ScheduleSearch) => ({ ...prev, workspaceId }) })
    },
    [navigate],
  )

  const setLessonId = useCallback(
    (lesson?: string) => {
      void navigate({ to: '/schedule', search: (prev: ScheduleSearch) => ({ ...prev, lesson }) })
    },
    [navigate],
  )

  return {
    view,
    dateKey,
    todayKey,
    anchor,
    range,
    workspaceId: search.workspaceId,
    lessonId: search.lesson,
    timezone,
    locale,
    weekStartsOn,
    direction,
    setView,
    openDay,
    goToday,
    shift,
    peekRange,
    setWorkspaceId,
    setLessonId,
  }
}

/** Local day keys the grid renders, DST-safe (steps by local days, not 24h). */
export function dayKeys(range: Range, count: number, timezone: string): string[] {
  const keys: string[] = []
  // Midnight local + 12h stays inside the same local day even on 23h days.
  let cursor = new Date(Date.parse(range.from) + 12 * 3_600_000)
  for (let index = 0; index < count; index += 1) {
    keys.push(localDateKey(cursor, timezone))
    cursor = shiftAnchor('day', cursor, 1, timezone)
  }
  return keys
}
