import type { Lesson, LessonTime } from './types'
import { lessonEnd } from './types'

type TimedLesson = LessonTime & Pick<Lesson, 'status'>

/** Where a lesson stands against the clock. */
export type LessonMoment = 'past' | 'now' | 'ahead' | 'cancelled'

export function lessonMoment(lesson: TimedLesson, now: Date): LessonMoment {
  if (lesson.status === 'CANCELLED') return 'cancelled'
  if (lesson.status === 'COMPLETED' || lessonEnd(lesson) <= now) return 'past'
  return Date.parse(lesson.scheduledStart) <= now.getTime() ? 'now' : 'ahead'
}

const JOIN_AHEAD = 15 * 60_000

/** Whether it is time to be in the call: from a little before the start until the end. */
export function isJoinTime(lesson: TimedLesson, now: Date): boolean {
  const moment = lessonMoment(lesson, now)
  return (
    moment === 'now' ||
    (moment === 'ahead' && Date.parse(lesson.scheduledStart) - now.getTime() <= JOIN_AHEAD)
  )
}

/** The lesson going on, or else the nearest one ahead. */
export function currentOrNextLesson<T extends TimedLesson>(
  lessons: readonly T[],
  now: Date,
): T | undefined {
  return lessons
    .filter((lesson) => ['now', 'ahead'].includes(lessonMoment(lesson, now)))
    .sort((a, b) => Date.parse(a.scheduledStart) - Date.parse(b.scheduledStart))
    .at(0)
}
