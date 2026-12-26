import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'

import { attachMaterial, isConflictError, queryKeys, skipErrorToast } from '@/shared/api'
import { toAttachedMaterial } from '@/entities/material'

export function useAttachMaterial(workspaceId: string) {
  const queryClient = useQueryClient()
  const { t } = useTranslation()

  return useMutation({
    mutationFn: async (materialId: string) => {
      const {
        data: { data },
      } = await attachMaterial({
        path: { workspace_id: workspaceId },
        body: { materialId },
        throwOnError: true,
        ...skipErrorToast,
      })

      return toAttachedMaterial(data)
    },
    onSuccess: (material) => {
      toast.success(t('workspaceMaterials.attach.success', { title: material.title }))
      void queryClient.invalidateQueries({
        queryKey: queryKeys.workspaceMaterials.byWorkspace(workspaceId),
      })
    },
    onError: (error) => {
      toast.error(
        t(
          isConflictError(error)
            ? 'workspaceMaterials.attach.duplicate'
            : 'workspaceMaterials.attach.failed',
        ),
      )
    },
  })
}
