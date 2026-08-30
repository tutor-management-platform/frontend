import { TZDate } from '@date-fns/tz'
import { addDays, addMonths, startOfDay, startOfMonth, startOfWeek } from 'date-fns'

// The API speaks UTC instants; the calendar draws the user's wall clock.
// Every conversion between the two lives in this module — nowhere else.

export type CalendarView = 'day' | 'week' | 'month'

export interface Range {
  /** UTC ISO, inclusive. */
  from: string
  /** UTC ISO, exclusive. */
  to: string
}

export type WeekStart = 0 | 1

export function deviceTimezone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
}

// getWeekInfo is stage-3; older engines expose it as a `weekInfo` accessor.
interface LocaleWithWeekInfo extends Intl.Locale {
  getWeekInfo?: () => { firstDay: number }
  weekInfo?: { firstDay: number }
}

/** First day of week for a BCP-47 locale: 0 = Sunday, 1 = Monday. */
export function firstDayOfWeek(locale: string): WeekStart {
  try {
    const intlLocale = new Intl.Locale(locale) as LocaleWithWeekInfo
    const firstDay = intlLocale.getWeekInfo?.().firstDay ?? intlLocale.weekInfo?.firstDay
    return firstDay === 7 ? 0 : 1
  } catch {
    return 1
  }
}

function toUtcIso(date: Date): string {
  return new Date(date.getTime()).toISOString()
}

/**
 * The instants the visible grid spans, computed on the user's wall clock.
 * For 'month' this is the full 6×7 grid including adjacent-month tails —
 * we request exactly what we draw.
 */
export function visibleRange(
  view: CalendarView,
  anchor: Date,
  timezone: string,
  weekStartsOn: WeekStart,
): Range {
  const zoned = new TZDate(anchor.getTime(), timezone)
  let start: Date
  let end: Date
  switch (view) {
    case 'day':
      start = startOfDay(zoned)
      end = addDays(start, 1)
      break
    case 'week':
      start = startOfWeek(zoned, { weekStartsOn })
      end = addDays(start, 7)
      break
    case 'month':
      start = startOfWeek(startOfMonth(zoned), { weekStartsOn })
      end = addDays(start, 42)
      break
  }
  return { from: toUtcIso(start), to: toUtcIso(end) }
}

/** Move the anchor by one view-sized step on the user's calendar. */
export function shiftAnchor(
  view: CalendarView,
  anchor: Date,
  direction: 1 | -1,
  timezone: string,
): Date {
  const zoned = new TZDate(anchor.getTime(), timezone)
  const moved =
    view === 'month' ? addMonths(zoned, direction) : addDays(zoned, direction * (view === 'week' ? 7 : 1))
  return new Date(moved.getTime())
}

/** Local calendar date key 'YYYY-MM-DD' in the given zone — buckets grid cells. */
export function localDateKey(instant: string | Date, timezone: string): string {
  const zoned = new TZDate(new Date(instant).getTime(), timezone)
  const month = String(zoned.getMonth() + 1).padStart(2, '0')
  const day = String(zoned.getDate()).padStart(2, '0')
  return `${zoned.getFullYear()}-${month}-${day}`
}

/** Wall-clock minutes since local midnight — positions blocks on the time grid. */
export function minutesIntoDay(instant: string | Date, timezone: string): number {
  const zoned = new TZDate(new Date(instant).getTime(), timezone)
  return zoned.getHours() * 60 + zoned.getMinutes()
}

/**
 * Wall-clock 'YYYY-MM-DD' + 'HH:mm' in a zone → UTC instant.
 * Returns null for local times that don't exist (DST spring-forward gap):
 * TZDate resolves the gap by shifting the clock, so a round-trip mismatch
 * means the user picked a time that never happens on that date.
 */
export function wallClockToInstant(dateKey: string, time: string, timezone: string): Date | null {
  const [year, month, day] = dateKey.split('-').map(Number)
  const [hours, minutes] = time.split(':').map(Number)
  const zoned = new TZDate(year, month - 1, day, hours, minutes, 0, 0, timezone)
  if (zoned.getHours() !== hours || zoned.getMinutes() !== minutes || zoned.getDate() !== day) {
    return null
  }
  return new Date(zoned.getTime())
}

export function formatTime(instant: string | Date, timezone: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: timezone,
  }).format(new Date(instant))
}

export function formatDate(
  instant: string | Date,
  timezone: string,
  locale: string,
  style: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' },
): string {
  return new Intl.DateTimeFormat(locale, { ...style, timeZone: timezone }).format(
    new Date(instant),
  )
}
