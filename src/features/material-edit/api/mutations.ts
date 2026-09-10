import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'

import { queryKeys, updateMaterial } from '@/shared/api'

export function useEditMaterial() {
  const queryClient = useQueryClient()
  const { t } = useTranslation()

  return useMutation({
    mutationFn: async (data: Parameters<typeof updateMaterial>[0]) => {
      const { data: response } = await updateMaterial({ ...data, throwOnError: true })
      return response
    },
    onSuccess: () => {
      toast.success(t('materials.edit.success'))
      void queryClient.invalidateQueries({ queryKey: queryKeys.materials.all })
    },
  })
}
