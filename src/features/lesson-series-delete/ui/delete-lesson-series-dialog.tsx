import { useState } from 'react'
import { Trash2Icon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import type { UpcomingLessonsAction } from '@/shared/api'
import { isNotFoundError } from '@/shared/api'
import { ChoiceCards } from '@/entities/lesson-series'
import type { LessonSeries } from '@/entities/lesson-series'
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
import { useDeleteLessonSeries } from '../api/mutations'

interface DeleteLessonSeriesDialogProps {
  series: LessonSeries
  /** What the list calls this series: a series can have no title of its own. */
  name: string
}

// Same contract as deleting one lesson: the dialog waits for the API, stays
// open on failure and closes when the series is already gone.
export function DeleteLessonSeriesDialog({ series, name }: DeleteLessonSeriesDialogProps) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [lessons, setLessons] = useState<UpcomingLessonsAction>('keep')
  const deleteSeries = useDeleteLessonSeries(series.id)
  const { remainingLessons, startedLessons } = series
  const triggerLabel = `${t('schedule.series.delete.trigger')}: ${name}`

  return (
    <AlertDialog
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen)
        if (nextOpen) setLessons('keep')
      }}
    >
      <AlertDialogTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            className="text-muted-foreground max-md:size-11"
            aria-label={triggerLabel}
            title={triggerLabel}
          />
        }
      >
        <Trash2Icon />
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('schedule.series.delete.title')}</AlertDialogTitle>
          <AlertDialogDescription className="wrap-anywhere">
            {t('schedule.series.delete.description', { title: name })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {remainingLessons > 0 && (
          <ChoiceCards
            label={t('schedule.series.delete.choice')}
            value={lessons}
            onChange={setLessons}
            options={[
              {
                value: 'keep',
                title: t('schedule.series.delete.keep'),
                hint: t('schedule.series.delete.keepHint', { count: remainingLessons }),
              },
              {
                value: 'delete',
                title: t('schedule.series.delete.delete'),
                hint: t('schedule.series.delete.deleteHint', { count: remainingLessons }),
              },
            ]}
          />
        )}
        {startedLessons > 0 && (
          <p className="text-muted-foreground text-sm">
            {t('schedule.series.delete.startedStay', { count: startedLessons })}
          </p>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel className="max-md:h-11">{t('common.cancel')}</AlertDialogCancel>
          <Button
            variant="destructive"
            className="max-md:h-11"
            disabled={deleteSeries.isPending}
            onClick={() =>
              deleteSeries.mutate(lessons, {
                onSuccess: () => {
                  toast.success(t('schedule.series.delete.success'))
                  setOpen(false)
                },
                onError: (error) => {
                  if (isNotFoundError(error)) setOpen(false)
                },
              })
            }
          >
            {deleteSeries.isPending && <Spinner data-icon="inline-start" />}
            {t('schedule.series.delete.submit')}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
