import type {
  WorkspaceResponse,
  WorkspaceSummary as WorkspaceSummaryDto,
} from '@/shared/api'
import type { Workspace, WorkspaceStatus, WorkspaceSummary } from './types'

const WORKSPACE_STATUSES: readonly WorkspaceStatus[] = ['ACTIVE', 'ARCHIVED']

function isWorkspaceStatus(value: string): value is WorkspaceStatus {
  return (WORKSPACE_STATUSES as readonly string[]).includes(value)
}

function toStatus(value: string, source: string): WorkspaceStatus {
  if (!isWorkspaceStatus(value)) {
    throw new Error(`${source}: unknown status "${value}"`)
  }
  return value
}

// wire → domain boundary. If the backend contract drifts, the regenerated
// DTOs change and these functions fail to compile — one place to fix,
// UI stays intact.
export function toWorkspaceSummary(dto: WorkspaceSummaryDto): WorkspaceSummary {
  const { id, name, status } = dto
  if (!id || !name || !status) {
    throw new Error('toWorkspaceSummary: WorkspaceSummary missing required fields (id, name, status)')
  }
  return {
    id,
    name,
    description: dto.description,
    status: toStatus(status, 'toWorkspaceSummary'),
  }
}

export function toWorkspace(dto: WorkspaceResponse): Workspace {
  const { id, tutorId, name, status, createdAt, updatedAt } = dto
  if (!id || !tutorId || !name || !status || !createdAt || !updatedAt) {
    throw new Error(
      'toWorkspace: WorkspaceResponse missing required fields (id, tutorId, name, status, createdAt, updatedAt)',
    )
  }
  return {
    id,
    tutorId,
    name,
    description: dto.description,
    lessonPrice: dto.lessonPrice,
    currency: dto.currency,
    status: toStatus(status, 'toWorkspace'),
    createdAt,
    updatedAt,
  }
}
