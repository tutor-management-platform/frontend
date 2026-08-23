import type { HomeworkStatus } from '@/shared/api'

export interface Homework {
  id: string
  workspaceId: string
  title: string
  description: string
  dueDate?: string
  status: HomeworkStatus
  workspaceName?: string
  createdAt: string
  updatedAt: string
}

export type { HomeworkStatus }
