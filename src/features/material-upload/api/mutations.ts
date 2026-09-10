import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'

import { createMaterial, queryKeys, uploadToPresignedUrl } from '@/shared/api'

interface UploadMaterialInput {
  file: File
  title: string
  description?: string
  categoryId?: string
  onProgress?: (percent: number) => void
}

export function useUploadMaterial() {
  const queryClient = useQueryClient()
  const { t } = useTranslation()

  return useMutation({
    // Two steps behind one mutation: the row is created to reserve a signed
    // upload ticket, then the bytes go straight to storage.
    mutationFn: async ({ file, title, description, categoryId, onProgress }: UploadMaterialInput) => {
      const { data } = await createMaterial({
        body: {
          title,
          description: description || undefined,
          fileName: file.name,
          mimeType: file.type || 'application/octet-stream',
          fileSizeBytes: file.size,
          categoryId,
        },
        throwOnError: true,
      })

      await uploadToPresignedUrl({
        url: data.upload.url,
        file,
        headers: data.upload.requiredHeaders,
        onProgress,
      })

      return data.material
    },
    onSuccess: (material) => {
      toast.success(t('materials.upload.success', { title: material.title }))
      void queryClient.invalidateQueries({ queryKey: queryKeys.materials.all })
    },
    onError: () => {
      toast.error(t('materials.upload.failed'))
    },
  })
}
