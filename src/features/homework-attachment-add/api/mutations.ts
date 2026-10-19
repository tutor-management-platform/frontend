import { useRef } from 'react'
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

async function uploadToLibrary({ file, onProgress }: AttachFileInput): Promise<string> {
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
  return data.material.id
}

async function attachSavedMaterial(homeworkId: string, materialId: string) {
  try {
    await attachMaterialToHomework({
      path: { homework_id: homeworkId },
      body: { materialId },
      throwOnError: true,
      ...skipErrorToast,
    })
  } catch (error) {
    // A conflict means an earlier attempt did attach it and only the response
    // was lost.
    if (!isConflictError(error)) throw error
  }
}

function isSameFile(a: File, b: File) {
  return a.name === b.name && a.size === b.size && a.lastModified === b.lastModified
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
  // A file already saved to the library whose attach failed: a retry only
  // attaches it, instead of saving the same file to the library twice.
  const savedMaterialRef = useRef<{ file: File; materialId: string }>(undefined)

  return useMutation({
    mutationFn: async (input: AttachFileInput) => {
      if (!input.saveToLibrary) return uploadToHomework(homeworkId, input)

      const saved = savedMaterialRef.current
      const materialId =
        saved && isSameFile(saved.file, input.file)
          ? saved.materialId
          : await uploadToLibrary(input)
      savedMaterialRef.current = { file: input.file, materialId }
      await attachSavedMaterial(homeworkId, materialId)
      savedMaterialRef.current = undefined
    },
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
