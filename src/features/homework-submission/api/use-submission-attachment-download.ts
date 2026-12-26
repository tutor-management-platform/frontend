import { useTranslation } from 'react-i18next'

import { getSubmissionAttachmentDownloadUrl, skipErrorToast } from '@/shared/api'
import { useSignedDownload } from '@/shared/lib'
import type { SubmissionAttachment } from '@/entities/submission'

export function useSubmissionAttachmentDownload(homeworkId: string) {
  const { t } = useTranslation()

  return useSignedDownload<SubmissionAttachment>(async (attachment) => {
    const {
      data: { data },
    } = await getSubmissionAttachmentDownloadUrl({
      path: { homework_id: homeworkId, attachment_id: attachment.id },
      throwOnError: true,
      ...skipErrorToast,
    })
    return data.url
  }, t('submission.download.failed'))
}
