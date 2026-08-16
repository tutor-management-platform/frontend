import type { LessonResponse } from '@/shared/api'
import { toAmount } from '@/shared/lib'
import type { Lesson } from './types'

// wire → domain boundary, same contract as entities/workspace/model/mapper.ts:
// nullable → optional, decimal string → number, nothing re-validated.
export function toLesson(dto: LessonResponse): Lesson {
  return {
    id: dto.id,
    tutorId: dto.tutorId,
    workspaceId: dto.workspaceId ?? undefined,
    title: dto.title ?? undefined,
    description: dto.description ?? undefined,
    meetingUrl: dto.meetingUrl ?? undefined,
    scheduledStart: dto.scheduledStart,
    durationMinutes: dto.durationMinutes,
    status: dto.status,
    price: toAmount(dto.price),
    currency: dto.currency ?? undefined,
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
  }
}
