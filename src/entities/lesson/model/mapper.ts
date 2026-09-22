import type { LessonSummaryResponse } from '@/shared/api'
import type { Lesson } from './types'

export function toLesson(dto: LessonSummaryResponse): Lesson {
  return {
    id: dto.id,
    workspaceId: dto.workspaceId ?? undefined,
    title: dto.title ?? undefined,
    scheduledStart: dto.scheduledStart,
    durationMinutes: dto.durationMinutes,
    status: dto.status,
  }
}
