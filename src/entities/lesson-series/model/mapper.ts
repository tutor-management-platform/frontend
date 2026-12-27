import type { LessonSeriesResponse } from '@/shared/api'
import { toAmount } from '@/shared/lib'
import type { LessonSeries } from './types'

export function toLessonSeries(dto: LessonSeriesResponse): LessonSeries {
  return {
    id: dto.id,
    workspaceId: dto.workspaceId ?? undefined,
    title: dto.title ?? undefined,
    description: dto.description ?? undefined,
    meetingUrl: dto.meetingUrl ?? undefined,
    durationMinutes: dto.durationMinutes,
    price: toAmount(dto.price),
    currency: dto.currency ?? undefined,
    weekdays: dto.weekdays,
    intervalWeeks: dto.intervalWeeks,
    startTime: dto.startTime.slice(0, 5),
    timezone: dto.timezone,
    firstDate: dto.firstDate,
    endDate: dto.endDate,
    nextLessonStart: dto.nextLessonStart ?? undefined,
    startedLessons: dto.startedLessons,
    remainingLessons: dto.remainingLessons,
  }
}
