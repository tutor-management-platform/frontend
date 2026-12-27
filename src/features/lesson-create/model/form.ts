import type { TFunction } from 'i18next'
import { z } from 'zod'
import type { CreateLessonRequest, CreateLessonSeriesRequest } from '@/shared/api'
import { lessonFormSchema } from '@/entities/lesson'
import type { LessonFormValues } from '@/entities/lesson'
import { repeatError, repeatWeekdays } from '@/entities/lesson-series'
import type { RepeatValues } from '@/entities/lesson-series'

export interface CreateLessonFormValues extends LessonFormValues {
  /** null = a single lesson. */
  repeat: RepeatValues | null
}

export function createLessonFormSchema(t: TFunction, timezone: string, locale: string) {
  return lessonFormSchema(t, timezone)
    .safeExtend({ repeat: z.custom<RepeatValues | null>() })
    .superRefine(({ repeat, date }, ctx) => {
      const message = repeat && repeatError(t, repeat, date, locale)
      if (message) ctx.addIssue({ code: 'custom', path: ['repeat'], message })
    })
}

export function lessonDetails(value: LessonFormValues) {
  return {
    workspaceId: value.workspaceId || undefined,
    title: value.title.trim() || undefined,
    description: value.description.trim() || undefined,
    meetingUrl: value.meetingUrl.trim() || undefined,
    durationMinutes: value.durationMinutes,
    // Price and currency travel only as a pair.
    price: value.price ? value.price : undefined,
    currency: value.price ? value.currency : undefined,
  } satisfies Partial<CreateLessonRequest>
}

export function seriesRequest(
  value: LessonFormValues,
  repeat: RepeatValues,
): CreateLessonSeriesRequest {
  return {
    ...lessonDetails(value),
    weekdays: repeatWeekdays(repeat, value.date),
    intervalWeeks: repeat.intervalWeeks,
    startTime: value.time,
    firstDate: value.date,
    ...(repeat.ends === 'on'
      ? { endDate: repeat.endDate }
      : { lessonCount: Number(repeat.lessonCount) }),
  }
}
