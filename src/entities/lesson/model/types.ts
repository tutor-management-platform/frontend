export type LessonStatus = 'SCHEDULED'

export interface Lesson {
  id: string
  workspaceId?: string
  title?: string
  scheduledStart: string
  durationMinutes: number
  status: LessonStatus
}

export function lessonEnd(lesson: Lesson): Date {
  return new Date(Date.parse(lesson.scheduledStart) + lesson.durationMinutes * 60_000)
}
