import type { Weekday } from '@/shared/api'

// Days without a time ('YYYY-MM-DD'). They are counted in UTC, where every day
// has 24 hours, so clock changes cannot shift them.

export const WEEKDAYS = [
  'MO',
  'TU',
  'WE',
  'TH',
  'FR',
  'SA',
  'SU',
] as const satisfies readonly Weekday[]

const DATE = /^\d{4}-\d{2}-\d{2}$/

export function isDate(value: string): boolean {
  return DATE.test(value) && !Number.isNaN(Date.parse(value))
}

export function addDays(date: string, days: number): string {
  return new Date(Date.parse(date) + days * 86_400_000).toISOString().slice(0, 10)
}

export function weekdayOf(date: string): Weekday {
  return WEEKDAYS[(new Date(date).getUTCDay() + 6) % 7]
}

/** The days of a series that starts on `from` or on the first chosen weekday after it. */
export function seriesDates(
  weekdays: readonly Weekday[],
  intervalWeeks: number,
  from: string,
  until: string,
): string[] {
  const week = Array.from({ length: 7 }, (_, index) => addDays(from, index))
  const first = week.find((day) => weekdays.includes(weekdayOf(day)))
  if (!first) return []
  const monday = addDays(first, -WEEKDAYS.indexOf(weekdayOf(first)))
  const dates: string[] = []
  for (let start = monday; start <= until; start = addDays(start, 7 * intervalWeeks)) {
    for (const [index, weekday] of WEEKDAYS.entries()) {
      const day = addDays(start, index)
      if (weekdays.includes(weekday) && day >= first && day <= until) dates.push(day)
    }
  }
  return dates
}
