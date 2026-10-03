import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'

import { detachMaterial, queryKeys, skipErrorToast } from '@/shared/api'
import type { Material } from '@/entities/material'

export function useDetachMaterial(workspaceId: string) {
  const queryClient = useQueryClient()
  const { t } = useTranslation()

  return useMutation({
    mutationFn: async (material: Material) => {
      await detachMaterial({
        path: { workspace_id: workspaceId, material_id: material.id },
        throwOnError: true,
        ...skipErrorToast,
      })

      return material
    },
    onSuccess: (material) => {
      toast.success(t('workspaceMaterials.detach.success', { title: material.title }))
      void queryClient.invalidateQueries({
        queryKey: queryKeys.workspaceMaterials.byWorkspace(workspaceId),
      })
    },
    onError: () => {
      toast.error(t('workspaceMaterials.detach.failed'))
    },
  })
}
