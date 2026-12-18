import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { LibraryIcon, Link2Icon } from 'lucide-react'

import { attachmentLabel } from '@/entities/homework'
import type { HomeworkAttachment } from '@/entities/homework'
import { FileTypeIcon } from '@/entities/material'
import { formatFileSize } from '@/shared/lib'

interface HomeworkAttachmentRowProps {
  attachment: HomeworkAttachment
  primaryAction: ReactNode
  actions?: ReactNode
  /** The library mark is the tutor's business; students see a plain list. */
  showSource?: boolean
}

// A file or a link, nothing more: where it came from only shows as a small
// library mark for the tutor.
export function HomeworkAttachmentRow({
  attachment,
  primaryAction,
  actions,
  showSource = true,
}: HomeworkAttachmentRowProps) {
  const { t, i18n } = useTranslation()
  const label = attachmentLabel(attachment)
  const detail =
    attachment.kind === 'FILE'
      ? attachment.fileSizeBytes !== undefined &&
        formatFileSize(attachment.fileSizeBytes, i18n.language)
      : attachment.url

  return (
    <li className="flex min-w-0 items-center gap-3 px-3 py-2.5 sm:px-4">
      {attachment.kind === 'FILE' ? (
        <FileTypeIcon
          mimeType={attachment.mimeType ?? 'application/octet-stream'}
          className="size-10 rounded-lg"
        />
      ) : (
        <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
          <Link2Icon aria-hidden className="size-4" />
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <p className="flex min-w-0 items-center gap-1.5 text-sm font-medium">
          <span className="truncate" title={label}>
            {label}
          </span>
          {showSource && attachment.source === 'LIBRARY' && (
            <span className="shrink-0 text-muted-foreground" title={t('homeworks.attachments.fromLibrary')}>
              <LibraryIcon aria-hidden className="size-3.5" />
              <span className="sr-only">{t('homeworks.attachments.fromLibrary')}</span>
            </span>
          )}
        </p>
        {detail && (
          <p className="truncate text-xs tabular-nums text-muted-foreground" title={detail}>
            {detail}
          </p>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-1">
        {primaryAction}
        {actions}
      </div>
    </li>
  )
}
