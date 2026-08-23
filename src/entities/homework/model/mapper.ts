import type { HomeworkResponse } from '@/shared/api'
import type { Homework } from './types'

export function toHomework(dto: HomeworkResponse): Homework {
  return {
    id: dto.id,
    workspaceId: dto.workspaceId,
    workspaceName: dto.workspaceName ?? undefined,
    title: dto.title,
    description: dto.description ?? '',
    dueDate: dto.dueDate ?? undefined,
    status: dto.status,
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
  }
}
