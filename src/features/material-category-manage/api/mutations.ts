import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'

import {
  createMaterialCategory,
  deleteMaterialCategory,
  queryKeys,
  updateMaterialCategory,
} from '@/shared/api'
import type { MaterialCategoryColor } from '@/entities/material-category'
import { toMaterialCategory } from '@/entities/material-category'

function useCategoryInvalidation() {
  const queryClient = useQueryClient()

  return async () => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.materialCategories.all })
    await queryClient.invalidateQueries({ queryKey: queryKeys.materials.all })
  }
}

export function useCreateMaterialCategory() {
  const invalidate = useCategoryInvalidation()
  const { t } = useTranslation()

  return useMutation({
    mutationFn: async ({ name, color }: { name: string; color: MaterialCategoryColor }) => {
      const {
        data: { data },
      } = await createMaterialCategory({
        body: { name, color },
        throwOnError: true,
      })
      return toMaterialCategory(data)
    },
    onSuccess: async (category) => {
      toast.success(t('materials.categories.create.success', { name: category.name }))
      await invalidate()
    },
  })
}

export function useRenameMaterialCategory() {
  const invalidate = useCategoryInvalidation()
  const { t } = useTranslation()

  return useMutation({
    mutationFn: async ({
      id,
      name,
      color,
    }: {
      id: string
      name: string
      color: MaterialCategoryColor
    }) => {
      const {
        data: { data },
      } = await updateMaterialCategory({
        path: { category_id: id },
        body: { name, color },
        throwOnError: true,
      })
      return toMaterialCategory(data)
    },
    onSuccess: async () => {
      toast.success(t('materials.categories.rename.success'))
      await invalidate()
    },
  })
}

export function useDeleteMaterialCategory() {
  const invalidate = useCategoryInvalidation()
  const { t } = useTranslation()

  return useMutation({
    mutationFn: async (id: string) => {
      await deleteMaterialCategory({ path: { category_id: id }, throwOnError: true })
    },
    onSuccess: async () => {
      toast.success(t('materials.categories.delete.success'))
      await invalidate()
    },
  })
}
