import type { MaterialCategoryColor } from '../model/types'
import { categoryDotClass } from '../model/palette'
import { cn } from '@/shared/lib/utils'

interface CategoryDotProps {
  color: MaterialCategoryColor
  className?: string
}

export function CategoryDot({ color, className }: CategoryDotProps) {
  return (
    <span
      aria-hidden
      className={cn('size-2.5 shrink-0 rounded-full', categoryDotClass(color), className)}
    />
  )
}
