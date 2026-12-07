import { useState } from 'react'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'

import { getSubmissionAttachmentDownloadUrl, skipErrorToast } from '@/shared/api'
import type { SubmissionAttachment } from '@/entities/submission'

export function useSubmissionAttachmentDownload(homeworkId: string) {
  const { t } = useTranslation()
  const [pendingId, setPendingId] = useState<string>()

  async function download(attachment: SubmissionAttachment) {
    setPendingId(attachment.id)
    try {
      const { data } = await getSubmissionAttachmentDownloadUrl({
        path: { homework_id: homeworkId, attachment_id: attachment.id },
        throwOnError: true,
        ...skipErrorToast,
      })
      const link = document.createElement('a')
      link.href = data.url
      link.download = attachment.name ?? ''
      link.rel = 'noopener'
      link.click()
    } catch {
      toast.error(t('submission.download.failed'))
    } finally {
      setPendingId(undefined)
    }
  }

  return { download, pendingId }
}
