import type { MaterialCategoryColor } from '@/shared/api'

export interface MaterialCategory {
  id: string
  name: string
  color: MaterialCategoryColor
  createdAt: string
  updatedAt: string
}

export type { MaterialCategoryColor }
