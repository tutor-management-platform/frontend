export type WorkspaceStatus = 'ACTIVE' | 'ARCHIVED'

// Lean list item (GET /api/v1/workspaces) — the backend intentionally returns no
// pricing/dates in the collection.
export interface WorkspaceSummary {
  id: string
  name: string
  description?: string
  status: WorkspaceStatus
}

// Full aggregate (GET /api/v1/workspaces/{id}). Dates stay ISO strings; format at
// render time via Intl. Money = amount + ISO currency code, never pre-formatted.
export interface Workspace {
  id: string
  tutorId: string
  name: string
  description?: string
  lessonPrice?: number
  currency?: string
  status: WorkspaceStatus
  createdAt: string
  updatedAt: string
}

// A student in the workspace (GET /api/v1/workspaces/{id}/students). `tutorStudentId`
// is the roster entry the membership points at; the remove call takes it.
export interface WorkspaceMember {
  tutorStudentId: string
  studentId: string
  fullName: string
  email: string
  addedAt: string
}
