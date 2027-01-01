import type { TFunction } from 'i18next'
import { formatDate, localDateKey, minutesIntoDay, wallClockToInstant } from '@/shared/lib'

// The tutor picks a wall-clock date and time in their own zone; the API stores
// the instant. A date alone means the end of that day, not its first second.
export const DEFAULT_DUE_TIME = '23:59'

/** '' + '' = no deadline. */
export interface DeadlineValue {
  date: string
  time: string
}

export const NO_DEADLINE: DeadlineValue = { date: '', time: '' }

export function deadlineValue(dueDate: string | undefined, timezone: string): DeadlineValue {
  if (!dueDate) return NO_DEADLINE
  const minutes = minutesIntoDay(dueDate, timezone)
  const pad = (value: number) => String(value).padStart(2, '0')
  return {
    date: localDateKey(dueDate, timezone),
    time: `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`,
  }
}

export type DeadlineProblem = 'timeRequired' | 'nonexistentTime'

export function deadlineProblem(value: DeadlineValue, timezone: string): DeadlineProblem | null {
  if (!value.date) return null
  if (!value.time) return 'timeRequired'
  return wallClockToInstant(value.date, value.time, timezone) ? null : 'nonexistentTime'
}

export function deadlineMessage(t: TFunction, problem: DeadlineProblem): string {
  return problem === 'timeRequired'
    ? t('homeworks.create.errors.dueTimeRequired')
    : t('schedule.create.errors.nonexistentTime')
}

/** The instant to send; null = no deadline. Call only for a value without a problem. */
export function deadlineInstant(value: DeadlineValue, timezone: string): string | null {
  if (!value.date) return null
  return wallClockToInstant(value.date, value.time, timezone)?.toISOString() ?? null
}

export function formatDeadline(dueDate: string, timezone: string, locale: string): string {
  return formatDate(dueDate, timezone, locale, { dateStyle: 'medium', timeStyle: 'short' })
}
