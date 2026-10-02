export type LessonStatus = 'SCHEDULED'

export interface Lesson {
  id: string
  workspaceId?: string
  title?: string
  scheduledStart: string
  durationMinutes: number
  status: LessonStatus
}

export interface LessonDetails extends Lesson {
  description?: string
  meetingUrl?: string
  price?: number
  currency?: string
}

export function lessonEnd(lesson: Lesson): Date {
  return new Date(Date.parse(lesson.scheduledStart) + lesson.durationMinutes * 60_000)
}
