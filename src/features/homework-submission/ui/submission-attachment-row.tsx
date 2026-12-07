import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link2Icon } from 'lucide-react'

import { attachmentLabel } from '@/entities/homework'
import { FileTypeIcon } from '@/entities/material'
import { formatFileSize } from '@/shared/lib'

interface SubmissionAttachmentRowProps {
  kind: 'FILE' | 'LINK'
  name?: string
  url?: string
  mimeType?: string
  fileSizeBytes?: number
  /** Replaces the size or address line, e.g. with upload progress. */
  detail?: ReactNode
  actions?: ReactNode
}

export function SubmissionAttachmentRow({
  kind,
  name,
  url,
  mimeType,
  fileSizeBytes,
  detail,
  actions,
}: SubmissionAttachmentRowProps) {
  const { i18n } = useTranslation()
  const label = attachmentLabel({ name, url })
  const fallbackDetail =
    kind === 'FILE'
      ? fileSizeBytes !== undefined && formatFileSize(fileSizeBytes, i18n.language)
      : url

  return (
    <li className="flex min-w-0 items-center gap-3 px-3 py-2.5 sm:px-4">
      {kind === 'FILE' ? (
        <FileTypeIcon mimeType={mimeType ?? 'application/octet-stream'} className="size-10 rounded-lg" />
      ) : (
        <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
          <Link2Icon aria-hidden className="size-4" />
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="truncate text-sm font-medium" title={label}>
          {label}
        </p>
        {detail ??
          (fallbackDetail && (
            <p className="truncate text-xs tabular-nums text-muted-foreground" title={fallbackDetail}>
              {fallbackDetail}
            </p>
          ))}
      </div>

      {actions && <div className="flex shrink-0 items-center gap-1">{actions}</div>}
    </li>
  )
}
