import { useTranslation } from 'react-i18next'
import { DownloadIcon, ExternalLinkIcon, HourglassIcon } from 'lucide-react'

import { attachmentLabel } from '@/entities/homework'
import type { Submission } from '@/entities/submission'
import { cn } from '@/shared/lib/utils'
import { Button, buttonVariants, Spinner } from '@/shared/ui'
import { useSubmissionAttachmentDownload } from '../api/use-submission-attachment-download'
import { SubmissionAttachmentRow } from './submission-attachment-row'

const ICON_BUTTON = 'size-11 sm:size-8'
const MAX_GRADE = 10

interface SubmittedWorkProps {
  homeworkId: string
  submission: Submission
}

export function SubmittedWork({ homeworkId, submission }: SubmittedWorkProps) {
  const { t, i18n } = useTranslation()
  const { download, pendingId } = useSubmissionAttachmentDownload(homeworkId)

  const formatMoment = (iso: string) =>
    new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium', timeStyle: 'short' }).format(
      new Date(iso),
    )

  return (
    <div className="flex flex-col gap-5">
      {submission.submittedAt && (
        <p className="text-sm text-muted-foreground tabular-nums">
          {t(
            submission.status === 'SUBMITTED_LATE'
              ? 'submission.submitted.atLate'
              : 'submission.submitted.at',
            { date: formatMoment(submission.submittedAt) },
          )}
        </p>
      )}

      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium">{t('submission.form.answer')}</p>
        {submission.answer ? (
          <p className="rounded-xl bg-muted/50 p-3 text-base leading-relaxed whitespace-pre-wrap break-words">
            {submission.answer}
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">{t('submission.submitted.noAnswer')}</p>
        )}
      </div>

      {submission.attachments.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium">{t('submission.form.attachments')}</p>
          <ul className="flex flex-col divide-y rounded-xl border">
            {submission.attachments.map((attachment) => {
              const name = attachmentLabel(attachment)
              return (
                <SubmissionAttachmentRow
                  key={attachment.id}
                  {...attachment}
                  actions={
                    attachment.kind === 'LINK' ? (
                      <a
                        href={attachment.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={t('submission.openLink', { name })}
                        className={cn(buttonVariants({ variant: 'ghost', size: 'icon' }), ICON_BUTTON)}
                      >
                        <ExternalLinkIcon className="size-4" />
                      </a>
                    ) : (
                      <Button
                        variant="ghost"
                        size="icon"
                        className={ICON_BUTTON}
                        disabled={pendingId === attachment.id}
                        aria-label={t('submission.download.trigger', { name })}
                        onClick={() => void download(attachment)}
                      >
                        {pendingId === attachment.id ? <Spinner /> : <DownloadIcon className="size-4" />}
                      </Button>
                    )
                  }
                />
              )
            })}
          </ul>
        </div>
      )}

      {submission.status === 'REVIEWED' ? (
        <div className="flex flex-col gap-3 rounded-2xl bg-muted/50 p-3">
          <div className="flex items-baseline gap-2 rounded-xl bg-card p-4">
            <span className="text-[11px] font-medium tracking-widest text-muted-foreground uppercase">
              {t('submission.review.grade')}
            </span>
            <span className="ml-auto text-3xl font-semibold tracking-tight tabular-nums">
              {submission.grade}
            </span>
            <span className="text-sm text-muted-foreground tabular-nums">/ {MAX_GRADE}</span>
          </div>
          <div className="flex flex-col gap-1 px-1 pb-1">
            <p className="text-sm font-medium">{t('submission.review.feedback')}</p>
            <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">
              {submission.feedback ?? t('submission.review.noFeedback')}
            </p>
            {submission.feedbackAt && (
              <p className="text-xs text-muted-foreground tabular-nums">
                {formatMoment(submission.feedbackAt)}
              </p>
            )}
          </div>
        </div>
      ) : (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <HourglassIcon aria-hidden className="size-4" />
          {t('submission.review.pending')}
        </p>
      )}
    </div>
  )
}
