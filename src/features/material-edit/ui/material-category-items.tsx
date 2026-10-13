import { useTranslation } from 'react-i18next'

import type { Material } from '@/entities/material'
import { CategoryDot, useMaterialCategories } from '@/entities/material-category'
import {
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from '@/shared/ui'
import { useAssignMaterialCategory } from '../api/mutations'

const NO_CATEGORY = 'NONE'

interface MaterialCategoryItemsProps {
  material: Material
}

export function MaterialCategoryItems({ material }: MaterialCategoryItemsProps) {
  const { t } = useTranslation()
  const categoriesQuery = useMaterialCategories()
  const assignMutation = useAssignMaterialCategory()

  const categories = categoriesQuery.data ?? []

  if (categories.length === 0) {
    return (
      <DropdownMenuGroup>
        <DropdownMenuLabel>{t('materials.category.empty')}</DropdownMenuLabel>
      </DropdownMenuGroup>
    )
  }

  return (
    <DropdownMenuRadioGroup
      value={material.categoryId ?? NO_CATEGORY}
      onValueChange={(value) => {
        const categoryId = value === NO_CATEGORY ? null : value
        if (categoryId === (material.categoryId ?? null)) return

        assignMutation.mutate({
          materialId: material.id,
          categoryId,
          categoryName: categories.find((category) => category.id === categoryId)?.name,
        })
      }}
    >
      <DropdownMenuRadioItem value={NO_CATEGORY}>
        {t('materials.category.none')}
      </DropdownMenuRadioItem>
      {categories.map((category) => (
        <DropdownMenuRadioItem key={category.id} value={category.id}>
          <CategoryDot color={category.color} />
          <span className="truncate">{category.name}</span>
        </DropdownMenuRadioItem>
      ))}
    </DropdownMenuRadioGroup>
  )
}
