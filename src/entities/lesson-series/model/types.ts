import type { Weekday } from '@/shared/api'

export interface LessonSeries {
  id: string
  workspaceId?: string
  title?: string
  description?: string
  meetingUrl?: string
  durationMinutes: number
  price?: number
  currency?: string
  weekdays: Weekday[]
  intervalWeeks: number
  /** 'HH:mm' on the wall clock of `timezone`, like both dates below. */
  startTime: string
  timezone: string
  firstDate: string
  endDate: string
  nextLessonStart?: string
  startedLessons: number
  remainingLessons: number
}
