import type {
  WorkspaceMemberResponse,
  WorkspaceResponse,
  WorkspaceSummaryResponse,
} from '@/shared/api'
import { toAmount } from '@/shared/lib'
import type { Workspace, WorkspaceMember, WorkspaceSummary } from './types'

// wire → domain boundary. If the backend contract drifts, the regenerated
// DTOs change and these functions fail to compile — one place to fix,
// UI stays intact. Shape is guaranteed at runtime by the generated Zod
// response validators, so nothing is re-checked here; only the nullable →
// optional and decimal-string → number conversions happen.
export function toWorkspaceSummary(dto: WorkspaceSummaryResponse): WorkspaceSummary {
  return {
    id: dto.id,
    name: dto.name,
    description: dto.description ?? undefined,
    status: dto.status,
  }
}

export function toWorkspace(dto: WorkspaceResponse): Workspace {
  return {
    id: dto.id,
    tutorId: dto.tutorId,
    name: dto.name,
    description: dto.description ?? undefined,
    lessonPrice: toAmount(dto.lessonPrice),
    currency: dto.currency ?? undefined,
    status: dto.status,
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
  }
}

export function toWorkspaceMember(dto: WorkspaceMemberResponse): WorkspaceMember {
  return {
    tutorStudentId: dto.tutorStudentId,
    studentId: dto.studentId,
    fullName: dto.fullName,
    email: dto.email,
    addedAt: dto.addedAt,
  }
}
