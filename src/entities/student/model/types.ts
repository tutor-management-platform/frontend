export type StudentStatus = 'ACTIVE' | 'ARCHIVED'

// A student on the tutor's roster (GET /api/v1/students). `id` is the roster-link
// id (tutor_student), `studentId` is the student's user id. Dates stay ISO
// strings; money = amount + ISO currency code — both formatted only at render
// time via Intl. Absent customPrice means the workspace default applies.
export interface RosterStudent {
  id: string
  studentId: string
  fullName: string
  email: string
  avatarUrl?: string
  notes?: string
  customPrice?: number
  currency?: string
  status: StudentStatus
  createdAt: string
  updatedAt: string
}
