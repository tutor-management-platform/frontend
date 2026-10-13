import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'

import {
  attachMaterialToHomework,
  attachToHomework,
  createMaterial,
  isConflictError,
  queryKeys,
  reserveHomeworkUpload,
  skipErrorToast,
  uploadToPresignedUrl,
} from '@/shared/api'

interface AttachFileInput {
  file: File
  saveToLibrary: boolean
  onProgress?: (percent: number) => void
}

interface AttachLinkInput {
  url: string
  name?: string
}

export function titleFromFileName(fileName: string): string {
  const withoutExtension = fileName.replace(/\.[^./\\]+$/, '')
  return (withoutExtension || fileName).slice(0, 255)
}

function useRefreshAttachments(homeworkId: string) {
  const queryClient = useQueryClient()
  return () =>
    void queryClient.invalidateQueries({ queryKey: queryKeys.homework.attachments(homeworkId) })
}

async function uploadToLibrary(homeworkId: string, { file, onProgress }: AttachFileInput) {
  const { data } = await createMaterial({
    body: {
      title: titleFromFileName(file.name),
      fileName: file.name,
      mimeType: file.type || 'application/octet-stream',
      fileSizeBytes: file.size,
    },
    throwOnError: true,
    ...skipErrorToast,
  })
  await uploadToPresignedUrl({
    url: data.upload.url,
    file,
    headers: data.upload.requiredHeaders,
    onProgress,
  })
  await attachMaterialToHomework({
    path: { homework_id: homeworkId },
    body: { materialId: data.material.id },
    throwOnError: true,
    ...skipErrorToast,
  })
}

async function uploadToHomework(homeworkId: string, { file, onProgress }: AttachFileInput) {
  const { data: upload } = await reserveHomeworkUpload({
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
  // The homework only lists the file once it is in storage, so an upload cut
  // short leaves nothing behind to clean up.
  await attachToHomework({
    path: { homework_id: homeworkId },
    body: { kind: 'FILE', key: upload.key, fileName: file.name },
    throwOnError: true,
    ...skipErrorToast,
  })
}

export function useAttachHomeworkFile(homeworkId: string) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const refresh = useRefreshAttachments(homeworkId)

  return useMutation({
    mutationFn: async (input: AttachFileInput) =>
      input.saveToLibrary ? uploadToLibrary(homeworkId, input) : uploadToHomework(homeworkId, input),
    onSuccess: (_, { file, saveToLibrary }) => {
      toast.success(
        t(saveToLibrary ? 'homeworks.attachments.upload.savedToLibrary' : 'homeworks.attachments.upload.success', {
          name: file.name,
        }),
      )
      if (saveToLibrary) void queryClient.invalidateQueries({ queryKey: queryKeys.materials.all })
    },
    onError: () => {
      toast.error(t('homeworks.attachments.upload.failed'))
    },
    onSettled: refresh,
  })
}

export function useAttachHomeworkLink(homeworkId: string) {
  const { t } = useTranslation()
  const refresh = useRefreshAttachments(homeworkId)

  return useMutation({
    mutationFn: async ({ url, name }: AttachLinkInput) => {
      await attachToHomework({
        path: { homework_id: homeworkId },
        body: { kind: 'LINK', url, name },
        throwOnError: true,
        ...skipErrorToast,
      })
    },
    onSuccess: () => {
      toast.success(t('homeworks.attachments.link.success'))
      refresh()
    },
    onError: () => {
      toast.error(t('homeworks.attachments.link.failed'))
    },
  })
}

export function useAttachHomeworkMaterial(homeworkId: string) {
  const { t } = useTranslation()
  const refresh = useRefreshAttachments(homeworkId)

  return useMutation({
    mutationFn: async (materialId: string) => {
      const { data } = await attachMaterialToHomework({
        path: { homework_id: homeworkId },
        body: { materialId },
        throwOnError: true,
        ...skipErrorToast,
      })
      return data
    },
    onSuccess: (attachment) => {
      toast.success(t('homeworks.attachments.library.success', { name: attachment.name }))
      refresh()
    },
    onError: (error) => {
      toast.error(
        t(
          isConflictError(error)
            ? 'homeworks.attachments.library.duplicate'
            : 'homeworks.attachments.library.failed',
        ),
      )
    },
  })
}
