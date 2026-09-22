import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'

import { deleteMaterial, queryKeys, skipErrorToast } from '@/shared/api'

export function useDeleteMaterial() {
  const queryClient = useQueryClient()
  const { t } = useTranslation()

  return useMutation({
    mutationFn: async (materialId: string) => {
      await deleteMaterial({
        path: { material_id: materialId },
        throwOnError: true,
        ...skipErrorToast,
      })
    },
    onSuccess: () => {
      toast.success(t('materials.delete.success'))
      void queryClient.invalidateQueries({ queryKey: queryKeys.materials.all })
    },
    onError: () => {
      toast.error(t('materials.delete.failed'))
    },
  })
}
