import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import type { CreateLessonRequest } from '@/shared/api'
import { wallClockToInstant } from '@/shared/lib'
import { useScheduleConflicts } from '@/entities/lesson-series'
import { lessonDetails, seriesRequest } from '../model/form'
import type { CreateLessonFormValues } from '../model/form'
import { useCreateLesson, useCreateLessonSeries } from './mutations'

type Meeting = Pick<CreateLessonRequest, 'meetingPlatform' | 'meetingId'>

// What both create forms do on submit: one lesson, or a series when the form
// repeats. Resolves to true once created; a failure is already toasted or kept
// in `conflicts`.
export function useLessonSubmit(timezone: string) {
  const { t } = useTranslation()
  const createLesson = useCreateLesson()
  const createSeries = useCreateLessonSeries()
  const conflicts = useScheduleConflicts()

  const submit = async (
    value: CreateLessonFormValues,
    meetingFor: (meetingUrl: string) => Meeting,
    skipConflicts = false,
  ): Promise<boolean> => {
    try {
      if (value.repeat) {
        const series = await createSeries.mutateAsync({
          body: seriesRequest(value, value.repeat),
          skipConflicts,
        })
        const count = series.startedLessons + series.remainingLessons
        toast.success(t('schedule.repeat.success', { count }))
      } else {
        const start = wallClockToInstant(value.date, value.time, timezone)
        if (!start) return false // the schema already surfaced the error
        await createLesson.mutateAsync({
          ...lessonDetails(value),
          ...meetingFor(value.meetingUrl.trim()),
          scheduledStart: start.toISOString(),
        })
        toast.success(t('schedule.create.success'))
      }
      conflicts.clear()
      return true
    } catch (error) {
      conflicts.capture(error, skipConflicts)
      return false
    }
  }

  return { submit, conflicts, pending: createLesson.isPending || createSeries.isPending }
}
