import type { HomeworkResponse, HomeworkSummaryResponse } from '@/shared/api'
import type { Homework, HomeworkSummary } from './types'

export function toHomeworkSummary(dto: HomeworkSummaryResponse): HomeworkSummary {
  return {
    id: dto.id,
    workspaceId: dto.workspaceId,
    title: dto.title,
    dueDate: dto.dueDate ?? undefined,
    status: dto.status,
    createdAt: dto.createdAt,
  }
}

export function toHomework(dto: HomeworkResponse): Homework {
  return {
    ...toHomeworkSummary(dto),
    description: dto.description ?? '',
    updatedAt: dto.updatedAt,
  }
}
