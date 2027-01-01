export type LessonStatus = 'SCHEDULED' | 'COMPLETED' | 'CANCELLED'

export interface Lesson {
  id: string
  workspaceId?: string
  seriesId?: string
  /** Changed on its own, so it no longer takes the changes of its series. */
  isSeriesException: boolean
  title?: string
  scheduledStart: string
  durationMinutes: number
  status: LessonStatus
  /** Charges its students: always once completed, by the tutor's choice once cancelled. */
  chargeable: boolean
}

export interface LessonDetails extends Lesson {
  description?: string
  meetingUrl?: string
  price?: number
  currency?: string
}

export type AttendanceStatus = 'ATTENDED' | 'ABSENT'

export interface LessonParticipant {
  tutorStudentId: string
  fullName: string
  photoUrl?: string
  status: AttendanceStatus
  chargeable: boolean
  notified: boolean
}

export type LessonTime = Pick<Lesson, 'scheduledStart' | 'durationMinutes'>

export function lessonEnd(lesson: LessonTime): Date {
  return new Date(Date.parse(lesson.scheduledStart) + lesson.durationMinutes * 60_000)
}
