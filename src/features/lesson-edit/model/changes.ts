import type { LessonDetails, LessonFormValues } from '@/entities/lesson'
import type { UpdateLessonRequest } from '@/shared/api'
import { localDateKey, minutesIntoDay, wallClockToInstant } from '@/shared/lib'

export function lessonFormValues(lesson: LessonDetails, timezone: string): LessonFormValues {
  const minutes = minutesIntoDay(lesson.scheduledStart, timezone)
  const pad = (value: number) => String(value).padStart(2, '0')
  return {
    date: localDateKey(lesson.scheduledStart, timezone),
    time: `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`,
    durationMinutes: lesson.durationMinutes,
    workspaceId: lesson.workspaceId ?? '',
    title: lesson.title ?? '',
    description: lesson.description ?? '',
    meetingUrl: lesson.meetingUrl ?? '',
    price: lesson.price !== undefined ? String(lesson.price) : '',
    currency: lesson.currency ?? 'EUR',
  }
}

// PATCH semantics: an absent key keeps the stored value, null clears it — so
// only what the tutor changed is sent, and an emptied field travels as null.
export function lessonChanges(
  initial: LessonFormValues,
  value: LessonFormValues,
  timezone: string,
): UpdateLessonRequest {
  const changes: UpdateLessonRequest = {}
  if (value.date !== initial.date || value.time !== initial.time) {
    changes.scheduledStart = wallClockToInstant(value.date, value.time, timezone)?.toISOString()
  }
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
  return changes
}
