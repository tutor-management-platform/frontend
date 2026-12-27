import type { TFunction } from 'i18next'
import type { Weekday } from '@/shared/api'
import { firstDayOfWeek, formatDate, formatTime } from '@/shared/lib'
import { WEEKDAYS, addDays } from './dates'
import type { LessonSeries } from './types'

// 5 January 2026 is a Monday.
export function weekdayName(weekday: Weekday, locale: string, width: 'short' | 'long'): string {
  const day = addDays('2026-01-05', WEEKDAYS.indexOf(weekday))
  return formatDate(day, 'UTC', locale, { weekday: width })
}

/** All weekdays in the order of a calendar week in this locale. */
export function orderedWeekdays(locale: string): Weekday[] {
  return firstDayOfWeek(locale) === 0 ? ['SU', ...WEEKDAYS.slice(0, 6)] : [...WEEKDAYS]
}

export function weekdayList(
  weekdays: readonly Weekday[],
  locale: string,
  width: 'short' | 'long',
): string {
  const names = orderedWeekdays(locale)
    .filter((weekday) => weekdays.includes(weekday))
    .map((weekday) => weekdayName(weekday, locale, width))
  return new Intl.ListFormat(locale, width === 'long' ? {} : { type: 'unit' }).format(names)
}

/** A day of a series, with the year only when it is not the current one. */
export function formatDay(date: string, locale: string): string {
  return formatDate(date, 'UTC', locale, {
    day: 'numeric',
    month: 'long',
    year: date.startsWith(String(new Date().getFullYear())) ? undefined : 'numeric',
  })
}

/** For example "Tuesday and Thursday, 18:00, until 29 June". */
export function seriesRuleText(
  t: TFunction,
  {
    weekdays,
    intervalWeeks,
    startTime,
    endDate,
  }: Pick<LessonSeries, 'weekdays' | 'intervalWeeks' | 'startTime' | 'endDate'>,
  locale: string,
): string {
  const parts = {
    days: weekdayList(weekdays, locale, 'long'),
    time: formatTime(`1970-01-01T${startTime}Z`, 'UTC', locale),
    until: formatDay(endDate, locale),
  }
  return intervalWeeks === 1
    ? t('schedule.series.rule.weekly', parts)
    : t('schedule.series.rule.everyWeeks', { ...parts, count: intervalWeeks })
}
