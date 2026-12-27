import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import type { LessonDetails } from '@/entities/lesson'
import { ChoiceCards, ScheduleConflicts, useScheduleConflicts } from '@/entities/lesson-series'
import { useUserLocale } from '@/entities/user'
import { isNotFoundError } from '@/shared/api'
import type { LessonScope, UpdateLessonRequest } from '@/shared/api'
import { cn } from '@/shared/lib/utils'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Button,
  Spinner,
  buttonVariants,
} from '@/shared/ui'
import { useUpdateLesson } from '../api/mutations'

interface SaveScopeDialogProps {
  lesson: LessonDetails
  /** What the tutor changed; the dialog is open while it is set. */
  changes: UpdateLessonRequest | null
  timezone: string
  /** Back to the form, whose values stay. */
  onClose: () => void
  /** The changes are saved (the dialog has already toasted it), or the lesson is gone. */
  onSaved: () => void
}

export function SaveScopeDialog({
  lesson,
  changes,
  timezone,
  onClose,
  onSaved,
}: SaveScopeDialogProps) {
  // Kept while the dialog animates out. The lesson is kept with its changes: the
  // saved one arrives before the dialog closes and may already be an exception.
  const [asked, setAsked] = useState({ lesson, changes })
  if (changes && changes !== asked.changes) setAsked({ lesson, changes })

  return (
    <AlertDialog open={changes !== null} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
        {asked.changes && (
          <SaveScopeQuestion
            lesson={asked.lesson}
            changes={asked.changes}
            timezone={timezone}
            onSaved={onSaved}
          />
        )}
      </AlertDialogContent>
    </AlertDialog>
  )
}

function SaveScopeQuestion({
  lesson,
  changes,
  timezone,
  onSaved,
}: Pick<SaveScopeDialogProps, 'lesson' | 'timezone' | 'onSaved'> & {
  changes: UpdateLessonRequest
}) {
  const { t } = useTranslation()
  const locale = useUserLocale()
  const updateLesson = useUpdateLesson(lesson.id)
  const conflicts = useScheduleConflicts()
  const [scope, setScope] = useState<LessonScope>('this')
  const [started] = useState(() => Date.parse(lesson.scheduledStart) <= Date.now())
  const cannotMoveOthers =
    changes.scheduledStart !== undefined && (lesson.isSeriesException || started)
  const datesTaken = conflicts.items.length > 0

  const save = async (skipConflicts: boolean) => {
    // The lessons of a series share only the link, not the meeting behind it.
    const body =
      scope === 'following'
        ? { ...changes, meetingPlatform: undefined, meetingId: undefined }
        : changes
    try {
      await updateLesson.mutateAsync({ ...body, scope, skipConflicts })
      toast.success(t('schedule.edit.success'))
      onSaved()
    } catch (error) {
      // Taken dates are listed below; the rest is toasted by the mutation's onError.
      if (isNotFoundError(error)) onSaved()
      else conflicts.capture(error, skipConflicts)
    }
  }

  return (
    <>
      <AlertDialogHeader>
        <AlertDialogTitle>{t('schedule.scope.edit.title')}</AlertDialogTitle>
        <AlertDialogDescription>{t('schedule.scope.edit.description')}</AlertDialogDescription>
      </AlertDialogHeader>
      <ChoiceCards
        label={t('schedule.scope.label')}
        value={scope}
        onChange={(chosen) => {
          setScope(chosen)
          conflicts.clear()
        }}
        options={[
          {
            value: 'this',
            title: t('schedule.scope.this'),
            hint: t('schedule.scope.edit.thisHint'),
          },
          {
            value: 'following',
            title: t('schedule.scope.following'),
            hint: t(`schedule.scope.edit.${cannotMoveOthers ? 'unavailable' : 'followingHint'}`),
            disabled: cannotMoveOthers,
          },
        ]}
      />
      {cannotMoveOthers && (
        <Link
          to="/schedule/series"
          search={{ series: lesson.seriesId }}
          className={cn(buttonVariants({ variant: 'link' }), 'justify-self-start px-0 max-md:h-11')}
        >
          {t('schedule.scope.edit.openSeries')}
        </Link>
      )}
      <ScheduleConflicts
        items={conflicts.items}
        allTaken={conflicts.allTaken}
        action="save"
        timezone={timezone}
        locale={locale}
        pending={updateLesson.isPending}
        onSkip={() => void save(true)}
      />
      <AlertDialogFooter>
        <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
        {/* The same request would meet the same taken dates, so it waits for another choice. */}
        <Button disabled={updateLesson.isPending || datesTaken} onClick={() => void save(false)}>
          {updateLesson.isPending && !datesTaken && <Spinner data-icon="inline-start" />}
          {t('schedule.edit.submit')}
        </Button>
      </AlertDialogFooter>
    </>
  )
}
