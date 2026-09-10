export interface Material {
  id: string
  title: string
  description: string
  fileName: string
  mimeType: string
  fileSizeBytes: number
  categoryId?: string
  createdAt: string
  updatedAt?: string
}
