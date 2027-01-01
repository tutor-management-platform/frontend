import type { DashboardResponse } from '@/shared/api'
import { toAmount } from '@/shared/lib'
import type { Dashboard } from './types'

export function toDashboard(dto: DashboardResponse): Dashboard {
  return {
    lessons: dto.lessons.map((lesson) => ({
      id: lesson.id,
      title: lesson.title ?? undefined,
      description: lesson.description ?? undefined,
      workspaceId: lesson.workspaceId ?? undefined,
      workspaceName: lesson.workspaceName ?? undefined,
      scheduledStart: lesson.scheduledStart,
      durationMinutes: lesson.durationMinutes,
      status: lesson.status,
      meetingUrl: lesson.meetingUrl ?? undefined,
    })),
    homeworks: dto.homeworks.map((homework) => ({
      id: homework.id,
      title: homework.title,
      workspaceName: homework.workspaceName,
      dueDate: homework.dueDate ?? undefined,
      students: homework.students.map(({ fullName, photoUrl }) => ({
        fullName,
        photoUrl: photoUrl ?? undefined,
      })),
      toReview: homework.toReview,
    })),
    debts: dto.debts.map((debt) => ({
      tutorStudentId: debt.tutorStudentId,
      fullName: debt.fullName,
      currency: debt.currency,
      balance: toAmount(debt.balance) ?? 0,
    })),
    month: dto.month.map((figure) => ({
      currency: figure.currency,
      earned: toAmount(figure.earned) ?? 0,
      received: toAmount(figure.received) ?? 0,
    })),
  }
}
