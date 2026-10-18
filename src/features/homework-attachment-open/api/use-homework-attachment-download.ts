import { useState } from 'react'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'

import { getHomeworkAttachmentDownloadUrl, skipErrorToast } from '@/shared/api'
import type { HomeworkAttachment } from '@/entities/homework'

export function useHomeworkAttachmentDownload(homeworkId: string) {
  const { t } = useTranslation()
  const [pendingId, setPendingId] = useState<string>()

  async function download(attachment: HomeworkAttachment) {
    setPendingId(attachment.id)
    try {
      const { data } = await getHomeworkAttachmentDownloadUrl({
        path: { homework_id: homeworkId, attachment_id: attachment.id },
        throwOnError: true,
        ...skipErrorToast,
      })
      const link = document.createElement('a')
      link.href = data.url
      // Ignored for a cross-origin signed URL, where Content-Disposition decides.
      link.download = attachment.name ?? ''
      link.rel = 'noopener'
      link.click()
    } catch {
      toast.error(t('homeworks.attachments.download.failed'))
    } finally {
      setPendingId(undefined)
    }
  }

  return { download, pendingId }
}
