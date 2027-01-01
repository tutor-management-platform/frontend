import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { DashboardLesson } from '@/entities/dashboard'
import type { LessonSegment } from '@/entities/lesson'

export type Segment = LessonSegment<DashboardLesson>

export const MINUTE = 60_000
const DAY = 24 * 60 * MINUTE

/** The current time, refreshed as each minute turns over and when the tab is opened again. */
export function useNow(): Date {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    const tick = () => {
      clearTimeout(timer)
      setNow(new Date())
      timer = setTimeout(tick, MINUTE - (Date.now() % MINUTE))
    }
    timer = setTimeout(tick, MINUTE - (Date.now() % MINUTE))
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [])
  return now
}

/** Formats minutes the way people say them: "45 min", "2 h", "1 h 30 min". */
export function useDuration(): (minutes: number) => string {
  const { t } = useTranslation()
  return (total) => {
    const hours = Math.floor(total / 60)
    const minutes = total % 60
    if (hours === 0) return t('overview.duration.minutes', { minutes })
    if (minutes === 0) return t('overview.duration.hours', { hours })
    return t('overview.duration.both', { hours, minutes })
  }
}

/** Days from one local date ('YYYY-MM-DD') to another, negative when it has passed. */
export function daysBetween(fromKey: string, toKey: string): number {
  return Math.round((Date.parse(toKey) - Date.parse(fromKey)) / DAY)
}

/** "tomorrow", "2 days ago", "in 5 days". */
export function relativeDay(days: number, locale: string): string {
  return new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(days, 'day')
}

/** Whole hours of the day, the end one exclusive. */
export interface HourRange {
  from: number
  to: number
}

// A track is never drawn narrower than a working day, so one lesson does not fill it.
const WORKDAY: HourRange = { from: 9, to: 18 }

/** The hours a track has to cover to hold all of these lessons. */
export function hourRange(segments: readonly Segment[]): HourRange {
  return {
    from: Math.floor(Math.min(WORKDAY.from * 60, ...segments.map(({ startMin }) => startMin)) / 60),
    to: Math.ceil(Math.max(WORKDAY.to * 60, ...segments.map(({ endMin }) => endMin)) / 60),
  }
}

export const titleLinkClass =
  'rounded-sm outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring'

export const rowLinkClass =
  'rounded-lg outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring'
