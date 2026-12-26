import { useTranslation } from 'react-i18next'

import { getHomeworkAttachmentDownloadUrl, skipErrorToast } from '@/shared/api'
import { useSignedDownload } from '@/shared/lib'
import type { HomeworkAttachment } from '@/entities/homework'

export function useHomeworkAttachmentDownload(homeworkId: string) {
  const { t } = useTranslation()

  return useSignedDownload<HomeworkAttachment>(async (attachment) => {
    const {
      data: { data },
    } = await getHomeworkAttachmentDownloadUrl({
      path: { homework_id: homeworkId, attachment_id: attachment.id },
      throwOnError: true,
      ...skipErrorToast,
    })
    return data.url
  }, t('homeworks.attachments.download.failed'))
}
