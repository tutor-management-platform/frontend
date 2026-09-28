import type {
  MaterialResponse,
  MaterialSummaryResponse,
  WorkspaceMaterialResponse,
} from '@/shared/api'
import type { AttachedMaterial, Material } from './types'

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

export function toAttachedMaterial(dto: WorkspaceMaterialResponse): AttachedMaterial {
  return {
    ...toMaterialFromSummary(dto),
    attachedAt: dto.attachedAt,
  }
}
