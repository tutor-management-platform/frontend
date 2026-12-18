import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { RefreshCwIcon } from 'lucide-react'

import type { Homework } from '@/entities/homework'
import { isHandedIn, submissionState, useSubmission } from '@/entities/submission'
import { Alert, AlertDescription, AlertTitle, Button, Card, Skeleton } from '@/shared/ui'
import { SubmissionForm } from './submission-form'
import { SubmittedWork } from './submitted-work'

export function HomeworkSubmissionSection({ homework }: { homework: Homework }) {
  const { t } = useTranslation()
  const submissionQuery = useSubmission(homework.id)
  const submission = submissionQuery.data
  const [now] = useState(() => new Date())
  const state = submissionState(submission, homework.dueDate, now)

  return (
    <section aria-labelledby="homework-submission">
      <Card className="gap-4 p-4 md:p-6">
        <h2
          id="homework-submission"
          className="text-[11px] font-medium tracking-widest text-muted-foreground uppercase"
        >
          {t('submission.title')}
        </h2>

        {submissionQuery.isPending && (
          <div className="flex flex-col gap-3" aria-hidden>
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-32 w-full rounded-xl" />
            <Skeleton className="h-9 w-32" />
          </div>
        )}

        {submissionQuery.isError && (
          <Alert variant="destructive">
            <AlertTitle>{t('submission.error.title')}</AlertTitle>
            <AlertDescription>{t('submission.error.description')}</AlertDescription>
            <Button
              variant="outline"
              size="sm"
              className="mt-3 w-fit"
              onClick={() => void submissionQuery.refetch()}
            >
              <RefreshCwIcon data-icon="inline-start" />
              {t('common.retry')}
            </Button>
          </Alert>
        )}

        {submissionQuery.isSuccess &&
          (submission && isHandedIn(submission) ? (
            <SubmittedWork homeworkId={homework.id} submission={submission} />
          ) : (
            <SubmissionForm
              homeworkId={homework.id}
              submission={submission ?? null}
              overdue={state === 'OVERDUE'}
            />
          ))}
      </Card>
    </section>
  )
}
