import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'

import {
  addSubmissionAttachment,
  queryKeys,
  removeSubmissionAttachment,
  reserveSubmissionUpload,
  skipErrorToast,
  submitHomework,
  uploadToPresignedUrl,
} from '@/shared/api'
import { toSubmission } from '@/entities/submission'

interface UploadFileInput {
  file: File
  onProgress?: (percent: number) => void
}

interface AddLinkInput {
  url: string
  name?: string
}

function useRefreshSubmission(homeworkId: string) {
  const queryClient = useQueryClient()
  return () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.homework.submission(homeworkId) })
}

// Straight to storage through the signed link: the file never passes the API,
// and the submission only lists it once the upload has landed.
export function useUploadSubmissionFile(homeworkId: string) {
  const refresh = useRefreshSubmission(homeworkId)

  return useMutation({
    mutationFn: async ({ file, onProgress }: UploadFileInput) => {
      const {
        data: { data: upload },
      } = await reserveSubmissionUpload({
        path: { homework_id: homeworkId },
        body: {
          fileName: file.name,
          mimeType: file.type || 'application/octet-stream',
          fileSizeBytes: file.size,
        },
        throwOnError: true,
        ...skipErrorToast,
      })
      await uploadToPresignedUrl({
        url: upload.url,
        file,
        headers: upload.requiredHeaders,
        onProgress,
      })
      await addSubmissionAttachment({
        path: { homework_id: homeworkId },
        body: { kind: 'FILE', key: upload.key, fileName: file.name },
        throwOnError: true,
        ...skipErrorToast,
      })
    },
    onSuccess: refresh,
  })
}

export function useAddSubmissionLink(homeworkId: string) {
  const { t } = useTranslation()
  const refresh = useRefreshSubmission(homeworkId)

  return useMutation({
    mutationFn: async ({ url, name }: AddLinkInput) => {
      await addSubmissionAttachment({
        path: { homework_id: homeworkId },
        body: { kind: 'LINK', url, name },
        throwOnError: true,
        ...skipErrorToast,
      })
    },
    onSuccess: refresh,
    onError: () => {
      toast.error(t('submission.link.failed'))
    },
  })
}

export function useRemoveSubmissionAttachment(homeworkId: string) {
  const { t } = useTranslation()
  const refresh = useRefreshSubmission(homeworkId)

  return useMutation({
    mutationFn: async (attachmentId: string) => {
      await removeSubmissionAttachment({
        path: { homework_id: homeworkId, attachment_id: attachmentId },
        throwOnError: true,
        ...skipErrorToast,
      })
    },
    onSuccess: refresh,
    onError: () => {
      toast.error(t('submission.remove.failed'))
    },
  })
}

export function useSubmitHomework(homeworkId: string) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (answer: string | undefined) => {
      const {
        data: { data },
      } = await submitHomework({
        path: { homework_id: homeworkId },
        body: { answer },
        throwOnError: true,
        ...skipErrorToast,
      })
      return toSubmission(data)
    },
    onSuccess: (submission) => {
      queryClient.setQueryData(queryKeys.homework.submission(homeworkId), submission)
      toast.success(t('submission.submit.success'))
    },
    onError: () => {
      toast.error(t('submission.submit.failed'))
    },
  })
}
