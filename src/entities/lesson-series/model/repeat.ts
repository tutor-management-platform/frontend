import type { TFunction } from 'i18next'
import type { Weekday } from '@/shared/api'
import { formatDay } from './rule-text'
import { addDays, isDate, seriesDates, weekdayOf } from './dates'

export const REPEAT_INTERVALS = [1, 2, 3, 4] as const

const LONGEST_SERIES_DAYS = 52 * 7

export interface RepeatValues {
  /** Empty until the tutor picks a day: the lesson repeats on the weekday of its date. */
  weekdays: Weekday[]
  intervalWeeks: number
  ends: 'on' | 'after'
  endDate: string
  /** A string from the <input>, like the price of a lesson. */
  lessonCount: string
}

export function defaultRepeat(date: string): RepeatValues {
  return {
    weekdays: [],
    intervalWeeks: 1,
    ends: 'on',
    endDate: isDate(date) ? addDays(date, 12 * 7) : '',
    lessonCount: '10',
  }
}

export function repeatWeekdays({ weekdays }: RepeatValues, date: string): Weekday[] {
  return weekdays.length > 0 || !isDate(date) ? weekdays : [weekdayOf(date)]
}

function longestSeries(repeat: RepeatValues, date: string): string[] {
  const weekdays = repeatWeekdays(repeat, date)
  const [first] = seriesDates(weekdays, 1, date, addDays(date, 6))
  return seriesDates(weekdays, repeat.intervalWeeks, first, addDays(first, LONGEST_SERIES_DAYS))
}

/** The days the lessons fall on; empty while the fields are not valid. */
export function repeatDates(repeat: RepeatValues, date: string): string[] {
  if (!isDate(date)) return []
  const dates = longestSeries(repeat, date)
  return repeat.ends === 'on'
    ? dates.filter((day) => day <= repeat.endDate)
    : dates.slice(0, Number(repeat.lessonCount))
}

export function repeatError(
  t: TFunction,
  repeat: RepeatValues,
  date: string,
  locale: string,
): string | undefined {
  if (!isDate(date)) return undefined
  const dates = longestSeries(repeat, date)
  if (repeat.ends === 'after') {
    const count = Number(repeat.lessonCount)
    return Number.isInteger(count) && count >= 1 && count <= dates.length
      ? undefined
      : t('schedule.repeat.errors.lessonCount', { max: dates.length })
  }
  if (!isDate(repeat.endDate)) return t('schedule.repeat.errors.endDateRequired')
  const latest = addDays(dates[0], LONGEST_SERIES_DAYS)
  if (repeat.endDate < dates[0]) {
    return t('schedule.repeat.errors.endDateEarly', { date: formatDay(dates[0], locale) })
  }
  if (repeat.endDate > latest) {
    return t('schedule.repeat.errors.endDateLate', { date: formatDay(latest, locale) })
  }
  return undefined
}
