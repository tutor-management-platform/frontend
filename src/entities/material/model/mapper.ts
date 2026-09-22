import type { MaterialResponse, MaterialSummaryResponse } from '@/shared/api'
import type { Material } from './types'

export function toMaterial(dto: MaterialResponse): Material {
  return {
    id: dto.id,
    title: dto.title,
    description: dto.description ?? '',
    fileName: dto.fileName,
    mimeType: dto.mimeType,
    fileSizeBytes: dto.fileSizeBytes,
    categoryId: dto.categoryId ?? undefined,
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
  }
}

export function toMaterialFromSummary(dto: MaterialSummaryResponse): Material {
  return {
    id: dto.id,
    title: dto.title,
    description: dto.description ?? '',
    fileName: dto.fileName,
    mimeType: dto.mimeType,
    fileSizeBytes: dto.fileSizeBytes,
    categoryId: dto.categoryId ?? undefined,
    createdAt: dto.createdAt,
  }
}
