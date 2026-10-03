import { z } from 'zod'
import type { TFunction } from 'i18next'
import { wallClockToInstant } from '@/shared/lib'

export const LESSON_DURATIONS = [30, 45, 60, 90, 120] as const

const DATE = /^\d{4}-\d{2}-\d{2}$/
const TIME = /^\d{2}:\d{2}$/

// Form contract for creating and editing a lesson. Date and time are the
// user's wall clock in `timezone`; the dialogs convert them to a UTC instant
// on submit (TZDate). Price mirrors the workspace form: string from the
// <input>, converted on submit, sent only together with its currency.
export function lessonFormSchema(t: TFunction, timezone: string) {
  return z
    .object({
      date: z.string().regex(DATE, t('schedule.create.errors.dateRequired')),
      time: z.string().regex(TIME, t('schedule.create.errors.timeRequired')),
      durationMinutes: z.number().int().positive(),
      // '' = no workspace; kept a plain string for the <select>.
      workspaceId: z.string(),
      title: z.string().trim().max(255, t('schedule.create.errors.titleMax')),
      description: z.string().trim(),
      meetingUrl: z
        .string()
        .trim()
        .refine((value) => value === '' || z.url().safeParse(value).success, {
          message: t('schedule.create.errors.meetingUrlInvalid'),
        }),
      price: z
        .string()
        .trim()
        .refine((value) => value === '' || (Number.isFinite(Number(value)) && Number(value) > 0), {
          message: t('schedule.create.errors.priceInvalid'),
        }),
      // Free string like the workspace form; the <select> limits offered codes.
      currency: z.string().min(1),
    })
    .superRefine((value, ctx) => {
      if (!DATE.test(value.date) || !TIME.test(value.time)) return
      if (wallClockToInstant(value.date, value.time, timezone) === null) {
        ctx.addIssue({
          code: 'custom',
          path: ['time'],
          message: t('schedule.create.errors.nonexistentTime'),
        })
      }
    })
}

export type LessonFormValues = z.infer<ReturnType<typeof lessonFormSchema>>
