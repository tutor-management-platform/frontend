import type { HomeworkResponse } from '@/shared/api'
import type { Homework } from './types'

export function toHomework(dto: HomeworkResponse): Homework {
  return {
    id: dto.id,
    tutorStudentId: dto.tutorStudentId,
    studentName: dto.studentName ?? undefined,
    title: dto.title,
    description: dto.description ?? undefined,
    dueDate: dto.dueDate ?? undefined,
    status: dto.status,
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
  }
}
