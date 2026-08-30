import type { StudentResponse } from '@/shared/api'
import { toAmount } from '@/shared/lib'
import type { RosterStudent } from './types'

// wire → domain boundary, same contract as `toUser`/`toWorkspace`: the generated
// Zod response validator guarantees the shape, so this only maps nullable fields
// to optional ones and parses the decimal-string price into a number.
export function toRosterStudent(dto: StudentResponse): RosterStudent {
  return {
    id: dto.id,
    studentId: dto.studentId,
    fullName: dto.fullName,
    email: dto.email,
    avatarUrl: dto.photoUrl ?? undefined,
    notes: dto.notes ?? undefined,
    customPrice: toAmount(dto.customLessonPrice),
    currency: dto.currency ?? undefined,
    status: dto.status,
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
  }
}
