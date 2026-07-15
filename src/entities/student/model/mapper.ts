import type { StudentDirectoryResponse } from '@/shared/api'
import type { RosterStudent, StudentStatus } from './types'

const STUDENT_STATUSES: readonly StudentStatus[] = ['ACTIVE', 'ARCHIVED']

function isStudentStatus(value: string): value is StudentStatus {
  return (STUDENT_STATUSES as readonly string[]).includes(value)
}

// wire → domain boundary, same contract as `toUser`/`toWorkspace`: throw loudly
// on a broken payload instead of letting half-empty rows reach the UI.
export function toRosterStudent(dto: StudentDirectoryResponse): RosterStudent {
  const { id, studentId, fullName, email, status, createdAt, updatedAt } = dto
  if (!id || !studentId || !fullName || !email || !status || !createdAt || !updatedAt) {
    throw new Error(
      'toRosterStudent: StudentDirectoryResponse missing required fields (id, studentId, fullName, email, status, createdAt, updatedAt)',
    )
  }
  if (!isStudentStatus(status)) {
    throw new Error(`toRosterStudent: unknown status "${status}"`)
  }
  return {
    id,
    studentId,
    fullName,
    email,
    avatarUrl: dto.avatarUrl,
    notes: dto.notes,
    customPrice: dto.customPrice,
    currency: dto.currency,
    status,
    createdAt,
    updatedAt,
  }
}
