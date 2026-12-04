import type { Lesson } from '@/entities/lesson'
import { localDateKey, minutesIntoDay } from '@/shared/lib'

export interface LessonDraft {
  date: string
  time: string
  durationMinutes: number
  title: string
  /** Set while an existing lesson is being edited in place. */
  lessonId?: string
}

export function draftOf(lesson: Lesson, timezone: string): LessonDraft {
  const minutes = minutesIntoDay(lesson.scheduledStart, timezone)
  const pad = (value: number) => String(value).padStart(2, '0')
  return {
    date: localDateKey(lesson.scheduledStart, timezone),
    time: `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`,
    durationMinutes: lesson.durationMinutes,
    title: lesson.title ?? '',
    lessonId: lesson.id,
  }
}
