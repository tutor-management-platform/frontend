import { useTranslation } from 'react-i18next'
import { DownloadIcon, ExternalLinkIcon, RefreshCwIcon } from 'lucide-react'

import { attachmentLabel, useHomeworkAttachments } from '@/entities/homework'
import type { Homework } from '@/entities/homework'
import { AddHomeworkAttachmentMenu } from '@/features/homework-attachment-add'
import { useHomeworkAttachmentDownload } from '@/features/homework-attachment-open'
import { RemoveHomeworkAttachmentDialog } from '@/features/homework-attachment-remove'
import { cn } from '@/shared/lib/utils'
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  buttonVariants,
  Card,
  Skeleton,
  Spinner,
} from '@/shared/ui'
import { HomeworkAttachmentRow } from './homework-attachment-row'

const ICON_BUTTON = 'size-11 sm:size-8'

interface HomeworkAttachmentsSectionProps {
  homework: Homework
  editable?: boolean
}

export function HomeworkAttachmentsSection({
  homework,
  editable = true,
}: HomeworkAttachmentsSectionProps) {
  const { t } = useTranslation()
  const attachmentsQuery = useHomeworkAttachments(homework.id)
  const { download, pendingId } = useHomeworkAttachmentDownload(homework.id)

  const attachments = attachmentsQuery.data ?? []
  const libraryIds = attachments
    .filter((attachment) => attachment.source === 'LIBRARY')
    .map((attachment) => attachment.id)

  return (
    <section aria-labelledby="homework-attachments">
      <Card className="gap-3 p-4 md:p-6">
        <div className="flex items-center justify-between gap-3">
          <h2
            id="homework-attachments"
            className="text-[11px] font-medium tracking-widest text-muted-foreground uppercase"
          >
            {t('homeworks.attachments.title')}
          </h2>
          {editable && (
            <AddHomeworkAttachmentMenu homeworkId={homework.id} attachedMaterialIds={libraryIds} />
          )}
        </div>

        {attachmentsQuery.isPending && (
          <div className="flex flex-col gap-3" aria-hidden>
            {[0, 1].map((row) => (
              <div key={row} className="flex items-center gap-3">
                <Skeleton className="size-10 rounded-lg" />
                <div className="flex flex-1 flex-col gap-1.5">
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-3 w-1/4" />
                </div>
              </div>
            ))}
          </div>
        )}

        {attachmentsQuery.isError && (
          <Alert variant="destructive">
            <AlertTitle>{t('homeworks.attachments.error.title')}</AlertTitle>
            <AlertDescription>{t('homeworks.attachments.error.description')}</AlertDescription>
            <Button
              variant="outline"
              size="sm"
              className="mt-3 w-fit"
              onClick={() => void attachmentsQuery.refetch()}
            >
              <RefreshCwIcon data-icon="inline-start" />
              {t('common.retry')}
            </Button>
          </Alert>
        )}

        {attachmentsQuery.isSuccess && attachments.length === 0 && (
          <p className="text-sm text-muted-foreground">
            {t(editable ? 'homeworks.attachments.empty' : 'homeworks.attachments.emptyReadOnly')}
          </p>
        )}

        {attachments.length > 0 && (
          <ul className="flex flex-col divide-y rounded-xl border">
            {attachments.map((attachment) => {
              const name = attachmentLabel(attachment)
              return (
                <HomeworkAttachmentRow
                  key={attachment.id}
                  attachment={attachment}
                  showSource={editable}
                  primaryAction={
                    attachment.kind === 'LINK' ? (
                      <a
                        href={attachment.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={t('homeworks.attachments.openLink', { name })}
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
                        aria-label={t('homeworks.attachments.download.trigger', { name })}
                        onClick={() => void download(attachment)}
                      >
                        {pendingId === attachment.id ? (
                          <Spinner />
                        ) : (
                          <DownloadIcon className="size-4" />
                        )}
                      </Button>
                    )
                  }
                  actions={
                    editable && (
                      <RemoveHomeworkAttachmentDialog homeworkId={homework.id} attachment={attachment} />
                    )
                  }
                />
              )
            })}
          </ul>
        )}
      </Card>
    </section>
  )
}
