export type LessonStatus = 'SCHEDULED'

// A lesson is an instant + duration. `scheduledStart` stays a UTC ISO string;
// the calendar converts to the user's wall clock only when positioning and
// formatting (shared/lib/datetime).
export interface Lesson {
  id: string
  tutorId: string
  workspaceId?: string
  title?: string
  description?: string
  meetingUrl?: string
  scheduledStart: string
  durationMinutes: number
  status: LessonStatus
  price?: number
  currency?: string
  createdAt: string
  updatedAt: string
}

export function lessonEnd(lesson: Lesson): Date {
  return new Date(Date.parse(lesson.scheduledStart) + lesson.durationMinutes * 60_000)
}
