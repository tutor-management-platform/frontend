import { useState } from 'react'
import { CheckIcon, Undo2Icon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { lessonEnd } from '@/entities/lesson'
import type { LessonDetails } from '@/entities/lesson'
import { Button, Spinner } from '@/shared/ui'
import { useChangeLessonStatus } from '../api/mutations'
import { CancelLessonDialog } from './cancel-lesson-dialog'

interface LessonStatusActionsProps {
  lesson: LessonDetails
  timezone: string
  locale: string
}

// A lesson completed by the clock has nothing to undo: back on SCHEDULED it
// would still be reported as completed. Only an early completion is undone.
export function LessonStatusActions({ lesson, timezone, locale }: LessonStatusActionsProps) {
  const { t } = useTranslation()
  const changeStatus = useChangeLessonStatus(lesson.id)
  const [now] = useState(() => Date.now())
  const finished = lessonEnd(lesson).getTime() <= now
  const completedEarly = lesson.status === 'COMPLETED' && !finished

  const pendingIcon = changeStatus.isPending && <Spinner data-icon="inline-start" />

  return (
    <div className="flex flex-wrap gap-2">
      {lesson.status === 'SCHEDULED' && (
        <Button
          variant="outline"
          size="sm"
          disabled={changeStatus.isPending}
          onClick={() =>
            changeStatus.mutate(
              { status: 'COMPLETED' },
              { onSuccess: () => toast.success(t('schedule.status.completed')) },
            )
          }
        >
          {pendingIcon || <CheckIcon data-icon="inline-start" />}
          {t('schedule.status.complete')}
        </Button>
      )}
      {(lesson.status === 'CANCELLED' || completedEarly) && (
        <Button
          variant="outline"
          size="sm"
          disabled={changeStatus.isPending}
          onClick={() =>
            changeStatus.mutate(
              { status: 'SCHEDULED' },
              { onSuccess: () => toast.success(t('schedule.status.restored')) },
            )
          }
        >
          {pendingIcon || <Undo2Icon data-icon="inline-start" />}
          {lesson.status === 'CANCELLED'
            ? t('schedule.status.restore')
            : t('schedule.status.undoComplete')}
        </Button>
      )}
      {lesson.status !== 'CANCELLED' && (
        <CancelLessonDialog lesson={lesson} timezone={timezone} locale={locale} />
      )}
    </div>
  )
}
