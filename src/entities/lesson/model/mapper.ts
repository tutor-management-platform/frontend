import type { LessonResponse, LessonSummaryResponse } from '@/shared/api'
import { toAmount } from '@/shared/lib'
import type { Lesson, LessonDetails } from './types'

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

export function toLessonDetails(dto: LessonResponse): LessonDetails {
  return {
    ...toLesson(dto),
    description: dto.description ?? undefined,
    meetingUrl: dto.meetingUrl ?? undefined,
    price: toAmount(dto.price),
    currency: dto.currency ?? undefined,
  }
}
