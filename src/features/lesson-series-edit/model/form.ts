import type { TFunction } from 'i18next'
import { z } from 'zod'
import type { UpdateLessonSeriesRequest } from '@/shared/api'
import { localDateKey } from '@/shared/lib'
import { lessonFormSchema } from '@/entities/lesson'
import type { LessonFormValues } from '@/entities/lesson'
import { formatDay } from '@/entities/lesson-series'
import type { LessonSeries, RepeatValues } from '@/entities/lesson-series'

export interface SeriesFormValues extends Omit<LessonFormValues, 'date'> {
  repeat: RepeatValues
}

export function seriesFormValues(series: LessonSeries): SeriesFormValues {
  return {
    time: series.startTime,
    durationMinutes: series.durationMinutes,
    workspaceId: series.workspaceId ?? '',
    title: series.title ?? '',
    description: series.description ?? '',
    meetingUrl: series.meetingUrl ?? '',
    price: series.price !== undefined ? String(series.price) : '',
    currency: series.currency ?? 'EUR',
    repeat: {
      weekdays: series.weekdays,
      intervalWeeks: series.intervalWeeks,
      ends: 'on',
      endDate: series.endDate,
      lessonCount: '',
    },
  }
}

// The API refuses a new last day before today but keeps an old one, so an
// untouched date is always fine.
function endDateError(
  t: TFunction,
  endDate: string,
  series: LessonSeries,
  locale: string,
): string | undefined {
  if (endDate === series.endDate) return undefined
  if (!z.iso.date().safeParse(endDate).success) {
    return t('schedule.repeat.errors.endDateRequired')
  }
  const today = localDateKey(new Date(), series.timezone)
  return endDate < today
    ? t('schedule.repeat.errors.endDateEarly', { date: formatDay(today, locale) })
    : undefined
}

export function seriesFormSchema(t: TFunction, series: LessonSeries, locale: string) {
  return z
    .object(lessonFormSchema(t, series.timezone).shape)
    .omit({ date: true })
    .extend({ repeat: z.custom<RepeatValues>() })
    .superRefine(({ repeat }, ctx) => {
      const message = endDateError(t, repeat.endDate, series, locale)
      if (message) ctx.addIssue({ code: 'custom', path: ['repeat'], message })
    })
}

// PATCH semantics, as for a single lesson: only what the tutor changed is sent,
// and an emptied field travels as null.
export function seriesChanges(
  initial: SeriesFormValues,
  value: SeriesFormValues,
): UpdateLessonSeriesRequest {
  const changes: UpdateLessonSeriesRequest = {}
  if (value.time !== initial.time) changes.startTime = value.time
  if (value.durationMinutes !== initial.durationMinutes) {
    changes.durationMinutes = value.durationMinutes
  }
  if (value.workspaceId !== initial.workspaceId) {
    changes.workspaceId = value.workspaceId || null
  }
  for (const field of ['title', 'description', 'meetingUrl'] as const) {
    const text = value[field].trim()
    if (text !== initial[field]) changes[field] = text || null
  }
  // Price and currency travel only as a pair, also when cleared.
  const price = value.price.trim()
  if (price !== initial.price || (price !== '' && value.currency !== initial.currency)) {
    changes.price = price || null
    changes.currency = price ? value.currency : null
  }
  const { weekdays, intervalWeeks, endDate } = value.repeat
  if (weekdays.toSorted().join() !== initial.repeat.weekdays.toSorted().join()) {
    changes.weekdays = weekdays
  }
  if (intervalWeeks !== initial.repeat.intervalWeeks) changes.intervalWeeks = intervalWeeks
  if (endDate !== initial.repeat.endDate) changes.endDate = endDate
  return changes
}
