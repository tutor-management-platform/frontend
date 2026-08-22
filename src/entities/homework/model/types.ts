import type { HomeworkStatus } from '@/shared/api'

export type Homework = {
  id: string
  tutorStudentId: string
  studentName: string | undefined
  title: string
  description: string | undefined
  dueDate: string | undefined
  status: HomeworkStatus
  createdAt: string
  updatedAt: string
}

export type { HomeworkStatus }
