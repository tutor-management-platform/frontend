import type { LessonParticipantResponse, LessonResponse, LessonSummaryResponse } from '@/shared/api'
import { toAmount } from '@/shared/lib'
import type { Lesson, LessonDetails, LessonParticipant } from './types'

export function toLesson(dto: LessonSummaryResponse): Lesson {
  return {
    id: dto.id,
    workspaceId: dto.workspaceId ?? undefined,
    seriesId: dto.seriesId ?? undefined,
    isSeriesException: dto.isSeriesException,
    title: dto.title ?? undefined,
    scheduledStart: dto.scheduledStart,
    durationMinutes: dto.durationMinutes,
    status: dto.status,
    chargeable: dto.chargeable,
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

export function toLessonParticipant(dto: LessonParticipantResponse): LessonParticipant {
  return {
    tutorStudentId: dto.tutorStudentId,
    fullName: dto.fullName,
    photoUrl: dto.photoUrl ?? undefined,
    status: dto.status,
    chargeable: dto.chargeable,
    notified: dto.notified,
  }
}
