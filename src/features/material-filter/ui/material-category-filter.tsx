import { useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'

import type { MaterialCategory } from '@/entities/material-category'
import { CategoryDot } from '@/entities/material-category'
import { Skeleton, ToggleGroup, ToggleGroupItem } from '@/shared/ui'

const ALL = 'ALL'

interface MaterialCategoryFilterProps {
  categories: MaterialCategory[]
  categoryId?: string
  isPending?: boolean
}

export function MaterialCategoryFilter({
  categories,
  categoryId,
  isPending,
}: MaterialCategoryFilterProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()

  if (isPending) {
    return <Skeleton className="h-8 w-52 rounded-full" />
  }

  if (categories.length === 0) {
    return null
  }

  const apply = (next: string) => {
    void navigate({
      to: '/materials',
      search: next === ALL ? { page: 0 } : { categoryId: next, page: 0 },
    })
  }

  return (
    <ToggleGroup
      aria-label={t('materials.filter.label')}
      value={[categoryId ?? ALL]}
      className="w-full flex-wrap"
      onValueChange={(groupValue) => apply(groupValue.at(0) ?? ALL)}
    >
      <ToggleGroupItem value={ALL} variant="outline" size="sm">
        {t('materials.filter.all')}
      </ToggleGroupItem>
      {categories.map((category) => (
        <ToggleGroupItem
          key={category.id}
          value={category.id}
          variant="outline"
          size="sm"
          title={category.name}
          className="max-w-48"
        >
          <CategoryDot color={category.color} />
          <span className="truncate">{category.name}</span>
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}
