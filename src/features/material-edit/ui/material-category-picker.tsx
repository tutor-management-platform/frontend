import { useTranslation } from 'react-i18next'
import { TagIcon } from 'lucide-react'

import type { Material } from '@/entities/material'
import { CategoryBadge, useMaterialCategories } from '@/entities/material-category'
import { Button, DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@/shared/ui'
import { MaterialCategoryItems } from './material-category-items'

interface MaterialCategoryPickerProps {
  material: Material
}

export function MaterialCategoryPicker({ material }: MaterialCategoryPickerProps) {
  const { t } = useTranslation()
  const categoriesQuery = useMaterialCategories()

  const category = categoriesQuery.data?.find((item) => item.id === material.categoryId)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          category ? (
            <button
              type="button"
              aria-label={t('materials.category.change', { title: material.title })}
            >
              <CategoryBadge category={category} className="cursor-pointer hover:opacity-80" />
            </button>
          ) : (
            <Button variant="ghost" size="sm" className="text-muted-foreground">
              <TagIcon data-icon="inline-start" />
              {t('materials.category.set')}
            </Button>
          )
        }
      />
      <DropdownMenuContent align="end" className="w-52">
        <MaterialCategoryItems material={material} />
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
