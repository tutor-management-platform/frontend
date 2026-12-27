import { useState } from 'react'
import { Trash2Icon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import type { LessonDetails } from '@/entities/lesson'
import { ChoiceCards } from '@/entities/lesson-series'
import { isNotFoundError } from '@/shared/api'
import type { LessonScope } from '@/shared/api'
import { formatDate, formatTime } from '@/shared/lib'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
  Button,
  Spinner,
} from '@/shared/ui'
import { useDeleteLesson } from '../api/mutations'

interface DeleteLessonDialogProps {
  lesson: LessonDetails
  timezone: string
  locale: string
  /** Called once the API answered 204 — the parent closes the details. */
  onDeleted: () => void
}

// The confirm button is a plain Button, not AlertDialogAction: the dialog
// stays open with a spinner until the API answers, and stays open on failure
// so the tutor can retry. A lesson that is already gone closes it, leaving the
// details sheet to show its not-found state.
export function DeleteLessonDialog({ lesson, timezone, locale, onDeleted }: DeleteLessonDialogProps) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [scope, setScope] = useState<LessonScope>('this')
  const deleteLesson = useDeleteLesson(lesson.id)
  const inSeries = lesson.seriesId !== undefined

  const day = formatDate(lesson.scheduledStart, timezone, locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
  const date = `${day}, ${formatTime(lesson.scheduledStart, timezone, locale)}`

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (next) setScope('this')
        setOpen(next)
      }}
    >
      <AlertDialogTrigger
        render={
          <Button variant="destructive">
            <Trash2Icon data-icon="inline-start" />
            {t('schedule.delete.trigger')}
          </Button>
        }
      />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {t(inSeries ? 'schedule.scope.delete.title' : 'schedule.delete.title')}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {inSeries
              ? t('schedule.scope.delete.description')
              : t('schedule.delete.description', {
                  title: lesson.title ?? t('schedule.grid.noTitle'),
                  date,
                })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {inSeries && (
          <ChoiceCards
            label={t('schedule.scope.label')}
            value={scope}
            onChange={setScope}
            options={[
              { value: 'this', title: t('schedule.scope.this'), hint: date },
              {
                value: 'following',
                title: t('schedule.scope.following'),
                hint: t('schedule.scope.delete.followingHint'),
              },
            ]}
          />
        )}
        <AlertDialogFooter>
          <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
          <Button
            variant="destructive"
            disabled={deleteLesson.isPending}
            onClick={() =>
              deleteLesson.mutate(inSeries ? scope : undefined, {
                onSuccess: () => {
                  toast.success(
                    t(
                      inSeries && scope === 'following'
                        ? 'schedule.scope.delete.success'
                        : 'schedule.delete.success',
                    ),
                  )
                  setOpen(false)
                  onDeleted()
                },
                onError: (error) => {
                  if (isNotFoundError(error)) setOpen(false)
                },
              })
            }
          >
            {deleteLesson.isPending && <Spinner data-icon="inline-start" />}
            {t(inSeries ? 'schedule.scope.delete.submit' : 'schedule.delete.submit')}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
