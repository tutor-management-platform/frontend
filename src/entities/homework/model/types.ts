import type { HomeworkStatus } from '@/shared/api'

/** A row of the homework list: the list sends no description. */
export interface HomeworkSummary {
  id: string
  workspaceId: string
  title: string
  dueDate?: string
  status: HomeworkStatus
  createdAt: string
}

export interface Homework extends HomeworkSummary {
  description: string
  updatedAt: string
}

export type { HomeworkStatus }
