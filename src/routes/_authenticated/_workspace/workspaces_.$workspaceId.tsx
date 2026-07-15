import { createFileRoute } from '@tanstack/react-router'
import { WorkspaceDetailPage } from '@/pages/workspace-detail'

export const Route = createFileRoute('/_authenticated/_workspace/workspaces_/$workspaceId')({
  component: WorkspaceDetailPage,
})
