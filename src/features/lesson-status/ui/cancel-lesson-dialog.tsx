import { useState } from 'react'
import { BanIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import type { LessonDetails } from '@/entities/lesson'
import { isNotFoundError } from '@/shared/api'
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
  Checkbox,
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  Spinner,
} from '@/shared/ui'
import { useChangeLessonStatus } from '../api/mutations'

interface CancelLessonDialogProps {
  lesson: LessonDetails
  timezone: string
  locale: string
}

// Like the delete dialog, the confirm button is a plain Button so the dialog
// stays open with a spinner until the API answers and stays open on failure.
export function CancelLessonDialog({ lesson, timezone, locale }: CancelLessonDialogProps) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [chargeable, setChargeable] = useState(false)
  const changeStatus = useChangeLessonStatus(lesson.id)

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
        setOpen(next)
        if (next) setChargeable(false)
      }}
    >
      <AlertDialogTrigger
        render={
          <Button variant="outline" size="sm">
            <BanIcon data-icon="inline-start" />
            {t('schedule.status.cancel.trigger')}
          </Button>
        }
      />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('schedule.status.cancel.title')}</AlertDialogTitle>
          <AlertDialogDescription>
            {t('schedule.status.cancel.description', {
              title: lesson.title ?? t('schedule.grid.noTitle'),
              date,
            })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <FieldGroup>
          <Field orientation="horizontal">
            <Checkbox
              id="lesson-cancel-charge"
              checked={chargeable}
              disabled={changeStatus.isPending}
              onCheckedChange={(checked) => setChargeable(checked)}
            />
            <div className="flex flex-col gap-1">
              <FieldLabel htmlFor="lesson-cancel-charge">
                {t('schedule.status.cancel.charge')}
              </FieldLabel>
              <FieldDescription>{t('schedule.status.cancel.chargeHint')}</FieldDescription>
            </div>
          </Field>
        </FieldGroup>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('schedule.status.cancel.keep')}</AlertDialogCancel>
          <Button
            variant="destructive"
            disabled={changeStatus.isPending}
            onClick={() =>
              changeStatus.mutate(
                { status: 'CANCELLED', chargeable },
                {
                  onSuccess: () => {
                    toast.success(t('schedule.status.cancel.success'))
                    setOpen(false)
                  },
                  onError: (error) => {
                    if (isNotFoundError(error)) setOpen(false)
                  },
                },
              )
            }
          >
            {changeStatus.isPending && <Spinner data-icon="inline-start" />}
            {t('schedule.status.cancel.submit')}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
