import type { MaterialCategory } from '../model/types'
import { categoryTintClass } from '../model/palette'
import { cn } from '@/shared/lib/utils'
import { Badge } from '@/shared/ui'

interface CategoryBadgeProps {
  category: MaterialCategory
  className?: string
}

export function CategoryBadge({ category, className }: CategoryBadgeProps) {
  return (
    <Badge
      variant="secondary"
      title={category.name}
      className={cn(
        'max-w-32 rounded-full border-transparent',
        categoryTintClass(category.color),
        className,
      )}
    >
      <span className="truncate">{category.name}</span>
    </Badge>
  )
}
