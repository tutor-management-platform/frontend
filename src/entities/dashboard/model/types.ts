import type { LessonStatus } from '@/shared/api'

export interface DashboardLesson {
  id: string
  title?: string
  description?: string
  workspaceId?: string
  workspaceName?: string
  scheduledStart: string
  durationMinutes: number
  status: LessonStatus
  meetingUrl?: string
}

export interface DashboardStudent {
  fullName: string
  photoUrl?: string
}

/** Homework with work handed in that the tutor has not reviewed yet. */
export interface DashboardHomework {
  id: string
  title: string
  workspaceName: string
  dueDate?: string
  /** The first few who handed in; `toReview` counts everyone. */
  students: DashboardStudent[]
  toReview: number
}

/** One row per student and currency; the balance is always negative. */
export interface DashboardDebt {
  tutorStudentId: string
  fullName: string
  currency: string
  balance: number
}

export interface DashboardMonth {
  currency: string
  earned: number
  received: number
}

export interface Dashboard {
  /** The last week and the next two, every status, by start. */
  lessons: DashboardLesson[]
  /** By deadline, the ones without it last. */
  homeworks: DashboardHomework[]
  debts: DashboardDebt[]
  month: DashboardMonth[]
}
