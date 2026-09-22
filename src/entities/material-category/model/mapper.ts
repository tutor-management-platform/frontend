import type { MaterialCategoryResponse } from '@/shared/api'
import type { MaterialCategory } from './types'

export function toMaterialCategory(dto: MaterialCategoryResponse): MaterialCategory {
  return {
    id: dto.id,
    name: dto.name,
    color: dto.color,
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
  }
}
